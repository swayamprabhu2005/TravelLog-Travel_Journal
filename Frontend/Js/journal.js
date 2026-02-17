import { supabase } from "../../auth.js";

const form = document.getElementById("journalForm");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const { data } = await supabase.auth.getUser();
  if (!data?.user) {
    alert("Please login first");
    return;
  }

  const journal = {
    title: title.value,
    date: date.value,
    narrative: narrative.value,
    transportTips: transport.value,
    restaurants: restaurants.value,
    budgetTips: budget.value,
    packingChecklist: packing.value,
    safetyTips: safety.value,
    customsLanguage: customs.value,
    media: media.value.split(",").map(x => x.trim())
  };

  const res = await fetch("http://localhost:5000/api/journals", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": data.user.id
    },
    body: JSON.stringify(journal)
  });

  if (res.ok) {
    alert("Journal saved!");
    form.reset();
  } else {
    alert("Error saving journal");
  }
});
