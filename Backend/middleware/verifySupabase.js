const { createClient } = require("@supabase/supabase-js");

const url = process.env.SUPABASE_URL;
let serviceKey = process.env.SUPABASE_SERVICE_KEY;

// Robust Fallback: If SUPABASE_SERVICE_KEY is a placeholder or not provided,
// fall back to the valid public anon key which is perfectly capable of calling getUser(token)
if (!serviceKey || serviceKey.includes("your-supabase-service-role-key-here") || serviceKey.trim() === "") {
  serviceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjc2x1c2thZWZlYWx1Yml0YmVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYyMjQ5NzUsImV4cCI6MjA4MTgwMDk3NX0.k9EWx5naoOqPlMzvUfFf6dqu31HFLa0xOnj79TZJJdA";
}

const supabase = createClient(url, serviceKey);

module.exports = async (req, res, next) => {

  const token = req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ error: "No token" });
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error) {
    return res.status(401).json({ error: "Invalid token" });
  }

  req.user = data.user;

  next();

};