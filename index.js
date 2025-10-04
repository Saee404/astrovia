// Load environment variables and required libraries
require('dotenv').config(); 
const express = require('express');
const axios = require('axios');
const fs = require('fs').promises; // Used to read our JSON file
const path = require('path');

const app = express();
const PORT = 3000;

// Serve static files from the 'public' directory
app.use(express.static('public'));


// --- API Route for NASA's Astronomy Picture of the Day ---
app.get('/api/apod', async (req, res) => {
    try {
        const apiKey = process.env.NASA_API_KEY;
        const nasaApiUrl = `https://api.nasa.gov/planetary/apod?api_key=${apiKey}`;
        const response = await axios.get(nasaApiUrl);
        res.json(response.data);
    } catch (error) {
        console.error('Error fetching APOD data:', error.message);
        res.status(500).json({ error: 'Failed to fetch data from NASA APOD' });
    }
});


// --- The NEW Unified API Route for All Events ---
app.get('/api/events', async (req, res) => {
    try {
        let allEvents = [];

        // 1. Fetch Rocket Launches from The Space Devs API
        const launchApiUrl = 'https://ll.thespacedevs.com/2.1.0/launch/upcoming/?limit=5';
        const launchResponse = await axios.get(launchApiUrl);
        const launches = launchResponse.data.results.map(launch => ({
            name: launch.name,
            date: launch.window_start,
            type: 'Rocket Launch',
            provider: launch.launch_service_provider.name
        }));
        allEvents.push(...launches);

        // 2. Fetch Solar Flares (CMEs) from NASA's DONKI API
        const apiKey = process.env.NASA_API_KEY;
        const today = new Date();
        const thirtyDaysFromNow = new Date(today);
        thirtyDaysFromNow.setDate(today.getDate() + 30);
        const startDate = today.toISOString().split('T')[0];
        const endDate = thirtyDaysFromNow.toISOString().split('T')[0];
        const donkiApiUrl = `https://api.nasa.gov/DONKI/CME?startDate=${startDate}&endDate=${endDate}&api_key=${apiKey}`;
        const donkiResponse = await axios.get(donkiApiUrl);
        const solarFlares = donkiResponse.data.map(flare => ({
            name: flare.note || 'Coronal Mass Ejection',
            date: flare.startTime,
            type: 'Solar Flare',
            link: flare.link
        }));
        allEvents.push(...solarFlares);

        // 3. Read Meteor Shower data from our local JSON file
        const meteorFilePath = path.join(__dirname, 'meteor-showers.json');
        const meteorData = await fs.readFile(meteorFilePath, 'utf-8');
        const meteorShowers = JSON.parse(meteorData).map(shower => ({
            name: shower.name,
            date: shower.peakDate,
            type: 'Meteor Shower'
        }));
        allEvents.push(...meteorShowers);

        // 4. Sort all combined events by date
        allEvents.sort((a, b) => new Date(a.date) - new Date(b.date));

        res.json(allEvents);

    } catch (error) {
        console.error('Error fetching unified event data:', error.message);
        res.status(500).json({ error: 'Failed to fetch event data' });
    }
});


// --- API Route for ISS Flyover Passes (Location Specific) ---
app.get('/api/iss-passes', async (req, res) => {
    const { lat, lon } = req.query;
    if (!lat || !lon) {
        return res.status(400).json({ error: 'Latitude and longitude are required' });
    }
    try {
        const apiKey = process.env.N2YO_API_KEY;
        const n2yoApiUrl = `https://api.n2yo.com/rest/v1/satellite/visualpasses/25544/${lat}/${lon}/0/7/60&apiKey=${apiKey}`;
        const response = await axios.get(n2yoApiUrl);
        res.json(response.data);
    } catch (error) {
        console.error('Error fetching ISS pass data:', error.message);
        res.status(500).json({ error: 'Failed to fetch ISS pass data' });
    }
});


// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});