// netlify/functions/lakesentrance-subscribe.js
//
// Subscribes an email address to the Lakes Entrance 2026 MailerLite group.
// Deploy alongside the other Fit City Events subscribe functions
// (vineyards-subscribe.js, inverloch-subscribe.js, shepparton-subscribe.js)
// in the shared fitcitytours/Fce-functions repo, netlify/functions folder.
//
// Requires the MAILERLITE_API_KEY environment variable to already be set
// on the fitcity-functions Netlify site (shared across all event functions).

const MAILERLITE_GROUP_ID = "190871426412054300"; // lakes-entrance-2026
const ALLOWED_ORIGINS = [
  "https://www.lakesentrance.run",
  "https://lakesentrance.run",
];

exports.handler = async function (event) {
  const origin = event.headers.origin || event.headers.Origin || "";
  const corsOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];

  const headers = {
    "Access-Control-Allow-Origin": corsOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
  };

  // Preflight
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  let email;
  try {
    const payload = JSON.parse(event.body || "{}");
    email = (payload.email || "").trim().toLowerCase();
  } catch (err) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: "Invalid request body" }),
    };
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailPattern.test(email)) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: "A valid email address is required" }),
    };
  }

  const apiKey = process.env.MAILERLITE_API_KEY;
  if (!apiKey) {
    console.error("MAILERLITE_API_KEY is not set");
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Server misconfiguration" }),
    };
  }

  try {
    const mlRes = await fetch("https://connect.mailerlite.com/api/subscribers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        email: email,
        groups: [MAILERLITE_GROUP_ID],
      }),
    });

    if (!mlRes.ok) {
      const errBody = await mlRes.text();
      console.error("MailerLite error", mlRes.status, errBody);
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: "Could not subscribe right now" }),
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true }),
    };
  } catch (err) {
    console.error("Subscribe function error", err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Unexpected error" }),
    };
  }
};
