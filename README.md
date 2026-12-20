# PakLead Finder — Pakistan Business Lead Finder & Website Sales CRM

An Electron desktop app that runs locally on your PC to find real Pakistani businesses with phone numbers, filter out businesses that **don't have a website yet**, and pitch them directly on **WhatsApp** to sell websites.

## Features

- **20 Pakistani Cities Built-in**: Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, Quetta, Sialkot, Gujranwala, Hyderabad, Abbottabad, Bahawalpur, Sargodha, Sukkur, Mardan, Gujrat, Rahim Yar Khan, Okara, Sahiwal.
- **17 High-Converting Niches**: Dentists, Clinics, Restaurants, Salons, Gyms, Real Estate, Schools/Academies, Hotels, Auto Dealers/Workshops, Clothing/Boutiques, Electronics/Mobile Shops, Pharmacies, Bakeries, Travel Agencies, Furniture, Lawyers, plus custom keyword search.
- **Free OpenStreetMap (Overpass API) Search** — works immediately with **zero API key**.
- **Optional Google Places API (New)** — add your own API key in **Settings** for richer Google Maps data (ratings, reviews, more phone numbers).
- **Pakistan Phone Normalizer** — formats `0300...`, `+92...`, `0092...` automatically and highlights **WhatsApp Ready** mobile numbers.
- **No-Website Lead Filter & Opportunity Score** — prioritizes businesses that have a phone number and no website.
- **Built-in Sales CRM** — track `New`, `Contacted`, `Interested`, `Follow-up`, `Won`, `Not Interested`, add notes, and store everything locally in JSON on your PC.
- **One-Click WhatsApp Pitch Composer** — includes ready-to-use **Roman Urdu** and **English** website sales templates with `{business}`, `{city}`, `{niche}`, `{sender}`, and `{agency}` placeholders.
- **CSV Export & Import** + **Manual Lead Add**.

## How to Run

```powershell
cd c:\Users\abdul\Downloads\n8
npm start
```

## Verification Checks

```powershell
npm run check
```

## Note on Data Sources

- **OpenStreetMap** is free and legal, though some smaller Pakistani shops may not have phone numbers listed there.
- For maximum phone-number coverage in Pakistan, enable the **Google Places API (New)** in Google Cloud Console and paste your API key into **Settings** inside the app.
