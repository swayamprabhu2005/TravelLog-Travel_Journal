const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

router.get("/:filename", async (req,res)=>{

const bucket = new mongoose.mongo.GridFSBucket(
mongoose.connection.db,
{ bucketName: "uploads" }
);

const stream = bucket.openDownloadStreamByName(req.params.filename);

stream.pipe(res);

});

module.exports = router;