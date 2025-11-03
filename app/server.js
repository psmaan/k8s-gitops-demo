const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.json({ message: 'Polling App', env: process.env.ENV || 'unknown' });
});

app.listen(PORT, () => {
    console.log(`Polling app running on port ${PORT}`);
});
