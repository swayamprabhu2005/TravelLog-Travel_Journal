import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

const supabase = createClient(
"YOUR_SUPABASE_URL",
"YOUR_SUPABASE_ANON_KEY"
);


const map = new maplibregl.Map({

container:"map",
style:"https://demotiles.maplibre.org/style.json",
center:[78.9629,20.5937],
zoom:4

});


let marker;

map.on("click",(e)=>{

const lng = e.lngLat.lng;
const lat = e.lngLat.lat;

document.getElementById("lat").value = lat;
document.getElementById("lng").value = lng;

if(marker) marker.remove();

marker = new maplibregl.Marker()
.setLngLat([lng,lat])
.addTo(map);

});


const form = document.getElementById("journalForm");

form.addEventListener("submit", async (e)=>{

e.preventDefault();

const { data } = await supabase.auth.getSession();

const token = data.session.access_token;

const formData = new FormData();

formData.append("title",title.value);
formData.append("date",date.value);
formData.append("narrative",narrative.value);

formData.append("transport",transport.value);
formData.append("restaurants",restaurants.value);
formData.append("budget",budget.value);
formData.append("packing",packing.value);
formData.append("safety",safety.value);
formData.append("customs",customs.value);

formData.append("lat",lat.value);
formData.append("lng",lng.value);


const files = images.files;

for(let i=0;i<files.length;i++){

formData.append("images",files[i]);

}


await fetch("http://localhost:5000/api/journals",{

method:"POST",

headers:{
Authorization:`Bearer ${token}`
},

body:formData

});


alert("Journal saved!");

});