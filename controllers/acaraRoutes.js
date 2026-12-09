const express = require("express");
const router = express.Router();
const c = require("./acaraController"); // sesuaikan path jika berbeda

router.post("/chat", c.chat);

module.exports = router;