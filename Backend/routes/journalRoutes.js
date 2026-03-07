const express = require("express");

const Journal = require("../models/Journal");
const verifySupabaseUser = require("../middleware/verifySupabase");
const upload = require("../middleware/gridfsStorage");

const router = express.Router();


/* CREATE JOURNAL */

router.post(
"/",
verifySupabaseUser,
upload.array("images",5),
async (req,res)=>{

try{

const images = req.files.map(file => ({
fileId:file.id,
filename:file.filename
}));

const journal = new Journal({

userId:req.user.id,
email:req.user.email,

title:req.body.title,
date:req.body.date,

narrative:req.body.narrative,

transportTips:req.body.transport,
restaurants:req.body.restaurants,
budgetTips:req.body.budget,
packingChecklist:req.body.packing,
safetyTips:req.body.safety,
customsLanguage:req.body.customs,

images,

location:{
coordinates:{
lat:req.body.lat,
lng:req.body.lng
}
}

});

await journal.save();

res.status(201).json(journal);

}catch(err){

res.status(500).json({error:err.message});

}

});


/* GET USER JOURNALS */

router.get("/", verifySupabaseUser, async (req,res)=>{

try{

const journals = await Journal.find({
email:req.user.email
}).sort({createdAt:-1});

res.json(journals);

}catch(err){

res.status(500).json({error:err.message});

}

});

module.exports = router;