const grid = document.getElementById("contributionGrid");

// Create 90 days grid (simple version)
const TOTAL_DAYS = 90;

// Example: days user created blogs
const activeDays = [2, 5, 12, 18, 23, 35, 36, 50, 67];

for (let i = 0; i < TOTAL_DAYS; i++) {
  const day = document.createElement("div");
  day.classList.add("day");

  if (activeDays.includes(i)) {
    day.classList.add("active");
  }

  grid.appendChild(day);
}
