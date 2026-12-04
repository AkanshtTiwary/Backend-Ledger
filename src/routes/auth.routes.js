const express = require("express")
const authController = require("../controllers/auth.controllers")


const router = express.Router()


/* POST /api/auth/register */
router.post("/Register", authController.userRegisterController)

/* POST/api/auth/login */
router.post("/login",authController.userLoginController)

module.exports = router