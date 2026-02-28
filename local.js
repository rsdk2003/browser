const app = require('./api/index.js');
const express = require('express');
const path = require('path');

app.use(express.static(path.join(__dirname, 'public')));

app.listen(3000, () => {
    console.log("Local Test: http://localhost:3000");
});