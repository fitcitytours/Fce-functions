// netlify/functions/shepparton-subscribe.js
// Adds an email to the "Shepparton Running Festival" MailerLite group.
// Replaces the existing file in fitcitytours/fce-functions: the only change is CORS
// (the old version had no Access-Control headers or OPTIONS handling, so a browser
// POST from shepp.run would be blocked).
const MAILERLITE_API_KEY = process.env.MAILERLITE_API_KEY;
const GROUP_ID = "63734096901179349"; // Shepparton Running Festival (general, undated)

const ALLOWED_ORIGINS = ["https://shepp.run", "https://www.shepp.run"];

exports.handler = async (event) => {
  const origin = (event.headers && (event.headers.origin || event.headers.Origin)) || "";
  const headers = {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };

  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers, body: "Method Not Allowed" };

  let email;
  try {
    email = (JSON.parse(event.body).email || "").trim();
  } catch (e) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Invalid request body" }) };
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Invalid email" }) };
  }

  try {
    const response = await fetch("https://connect.mailerlite.com/api/subscribers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": `Bearer ${MAILERLITE_API_KEY}`,
      },
      body: JSON.stringify({ email, groups: [GROUP_ID] }),
    });
    if (!response.ok) {
      const errText = await response.text();
      return { statusCode: 502, headers, body: JSON.stringify({ error: "MailerLite error", detail: errText }) };
    }
    return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: "Server error" }) };
  }
};
