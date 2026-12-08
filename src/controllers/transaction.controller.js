const transactionModel = require("../models/transaction.model")
const legerModel = require("../models/ledger.model")
const accountModel = require("../models/account.model")
const emailService = require("../services/email.service")
const mongoose = require("mongoose")

/**
 * - Create a new transaction
 * THE 10-STEP TRANSFER FLOW:
 * 1.Validate request
 * 2.Validate idempotency key
 * 3.Check account status
 * 4.Derive sender balance from ledger
 * 5.Create transaction (PENDING)
 * 6.Create DEBIT ledger entry
 * 7.Create CREDIT ledger entry
 * 8.Update transaction status to COMPLETED
 * 9.Commit MongoDB session
 * 10.Send email notifications
 */

async function createTransactionController(req,res){

    /**
     * 1. Validate request
     */
    const {fromAccount,toAccount,amount,idempotencyKey} = req.body

    if(!fromAccount || !toAccount || !amount || !idempotencyKey){
        return res.status(400).json({
            message:"FromAccount,ToAccount,Amount and IdempotencyKey are required fields"
        })
    }
    const fromUserAccout = await accountModel.findOne({
        _id:fromAccount,
    })
    const toUserAccount = await accountModel.findOne({
        _id:toAccount,
    })
    if(!fromUserAccout || !toUserAccount){
        return res.status(404).json({
            message:"FromAccount or ToAccount not found"
        })
    }
    /**
     * 2. Validate idempotency key
     */
const isTransactionAlreadyExists = await transactionModel.findOne({
    idempotencyKey: idempotencyKey
});

if (isTransactionAlreadyExists) {

    if (isTransactionAlreadyExists.status === "COMPLETED") {
        return res.status(200).json({
            message: "Transaction already completed",
            transaction: isTransactionAlreadyExists
        });
    }

    if (isTransactionAlreadyExists.status === "PENDING") {
        return res.status(200).json({
            message: "Transaction is still pending",
            transaction: isTransactionAlreadyExists
        });
    }

    if (isTransactionAlreadyExists.status === "FAILED") {
        return res.status(500).json({
            message: "Transaction has failed",
            transaction: isTransactionAlreadyExists
        });
    }
    if (isTransactionAlreadyExists.status === "REVERSED") {
        return res.status(500).json({
            message: "Transaction has been reversed please try again",
            transaction: isTransactionAlreadyExists
        });
    }
      /**
     * 3. Check account status
     */
    if(fromUserAccout.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE"){
        return res.status(400).json({
            message: "FromAccount or ToAccount must be active to process transaction"
        });
    }
    /**
     * 4. Derive sender balance from ledger
     */
    const balance = await fromUserAccout.getbalance()
    
    if(balance.balance < amount){
        return res.status(400).json({
            message: 'Insufficien balance. Current balance is ${balance}.Requested ammount is ${amount}'
        });
    }
  
}
 /**
  * 5. Create transaction (PENDING)
  */
    const session = await mongoose.startSession()
    session.startTransaction()
    const transaction = await transactionModel.create([{
        fromAccount: fromAccount,
        toAccount: toAccount,
        amount: amount,
        idempotencyKey: idempotencyKey,
        status: "PENDING"
    }], { session })

    const debitLedgerEntry = await legerModel.create([{
        account: fromAccount,
        transaction: transaction[0]._id,
        type: "DEBIT",
        amount: amount
    }], { session })

    const creditLedgerEntry = await legerModel.create([{
        account: toAccount,
        transaction: transaction[0]._id,
        type: "CREDIT",
        amount: amount
    }], { session })
    transaction.status = "COMPLETED"
    await transaction[0].save({ session })
    await session.commitTransaction()
    session.endSession()

    /**
     * 10. Send email notifications
     */
    await emailService.sendTransactionEmail(req.user.email, req.user.name, amount,toAccount)
    transaction: transaction
}