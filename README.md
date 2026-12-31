# Backend Ledger

An Express and MongoDB prototype for registering users, signing in and creating accounts. Each account belongs to a user and defaults to INR.

**Transfer status** · The [transaction route](src/routes/transaction.routes.js) runs authentication only. The draft [controller](src/controllers/transaction.controller.js) is disconnected. Do not use this prototype to move funds.

## Request flow

Express routes call controllers, which use Mongoose models. The user model hashes passwords with bcrypt. Protected routes read a JWT from a cookie or bearer header. The account model calculates a balance from credits minus debits.

## Run locally

Use Node.js 22.12+ and a local MongoDB instance. From the repository root, run

```sh
npm ci
cp src/.env.example src/.env
# Set JWT_SECRET to a fresh random value and configure Gmail OAuth below.
npm start
```

The server listens at [localhost:3000](http://localhost:3000). Nodemailer verifies Gmail on startup and sends a registration email after the HTTP response. Use a development mailbox with its OAuth client ID, client secret and refresh token.

| POST route | Input |
| --- | --- |
| `/api/auth/Register` | JSON with `name`, `email`, `password` |
| `/api/auth/login` | JSON with `email`, `password` |
| `/api/accounts` | Signed-in user's token |

No hosted demo is listed. The package's test command is a placeholder.
