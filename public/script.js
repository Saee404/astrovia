document.addEventListener('DOMContentLoaded', () => {
    // Check which page is loaded and run the correct functions
    
    if (document.getElementById('apod-container')) {
        fetchApodData();
    }

    if (document.getElementById('events-container')) {
        fetchEvents();
    }

    if (document.getElementById('location-form')) {
        const locationButton = document.getElementById('location-submit');
        locationButton.addEventListener('click', handleLocationSubmit);
    }
});

// --- Data Fetching and Display Functions ---
// (The rest of the functions are exactly the same as before)

// 1. Fetches and displays the Astronomy Picture of the Day
async function fetchApodData() {
    const container = document.getElementById('apod-container');
    try {
        const response = await fetch('/api/apod');
        const data = await response.json();
        if (data.error) { throw new Error(data.error); }
        container.innerHTML = `
            <h2>Astronomy Picture of the Day</h2>
            <h3>${data.title}</h3>
            <p>${new Date(data.date).toDateString()}</p>
            <img id="apod-image" src="${data.url}" alt="${data.title}">
            <p id="apod-explanation">${data.explanation}</p>
        `;
    } catch (error) {
        container.innerHTML = '<p style="color:red;">Could not load Picture of the Day. Please check the server logs.</p>';
        console.error('Error fetching APOD:', error);
    }
}

// 2. Fetches and displays the unified list of all events
async function fetchEvents() {
    const container = document.getElementById('events-container');
    container.innerHTML = '<p>Fetching upcoming events...</p>';
    try {
        const response = await fetch('/api/events');
        const events = await response.json();
        if (events.length === 0) {
            container.innerHTML = '<p>No upcoming events found.</p>';
            return;
        }
        container.innerHTML = '';
        events.forEach(event => {
            const eventCard = document.createElement('div');
            eventCard.className = 'event-card';
            const eventDate = new Date(event.date).toLocaleString();
            eventCard.innerHTML = `
                <div class="event-type">${event.type}</div>
                <h3>${event.name}</h3>
                <p><strong>Date:</strong> ${eventDate}</p>
                ${event.provider ? `<p><strong>Provider:</strong> ${event.provider}</p>` : ''}
                ${event.link ? `<a href="${event.link}" target="_blank">More Info</a>` : ''}
            `;
            container.appendChild(eventCard);
        });
    } catch (error) {
        container.innerHTML = '<p style="color:red;">Could not load event data.</p>';
        console.error('Error fetching events:', error);
    }
}

// 3. Handles the user submitting a city name
async function handleLocationSubmit() {
    const city = document.getElementById('city-input').value;
    const issContainer = document.getElementById('iss-container');
    if (!city) {
        issContainer.innerHTML = '<p style="color:orange;">Please enter a city name.</p>';
        return;
    }
    issContainer.innerHTML = `<p>Searching for ${city}...</p>`;
    try {
        const geocodeUrl = `https://nominatim.openstreetmap.org/search?city=${city}&format=json&limit=1`;
        const geoResponse = await fetch(geocodeUrl);
        const geoData = await geoResponse.json();
        if (geoData.length === 0) { throw new Error('City not found.'); }
        const lat = geoData[0].lat;
        const lon = geoData[0].lon;
        fetchIssPasses(lat, lon);
    } catch (error) {
        issContainer.innerHTML = `<p style="color:red;">Could not find location for ${city}.</p>`;
        console.error('Geocoding Error:', error);
    }
}

// 4. Fetches and displays ISS passes for a given lat/lon
async function fetchIssPasses(lat, lon) {
    const container = document.getElementById('iss-container');
    container.innerHTML = `<p>Fetching ISS flyover times for your location...</p>`;
    try {
        const response = await fetch(`/api/iss-passes?lat=${lat}&lon=${lon}`);
        const data = await response.json();
        if (!data.passes || data.passes.length === 0) {
            container.innerHTML = '<p>No upcoming ISS passes found for this location in the next 7 days.</p>';
            return;
        }
        container.innerHTML = '';
        data.passes.forEach(pass => {
            const passCard = document.createElement('div');
            passCard.className = 'iss-pass-card';
            const passDate = new Date(pass.startUTC * 1000).toLocaleString();
            passCard.innerHTML = `
                <h3>Pass Starts:</h3>
                <p>${passDate}</p>
                <p><strong>Duration:</strong> ${pass.duration} seconds</p>
                <p><strong>Max Elevation:</strong> ${pass.maxEl}°</p>
            `;
            container.appendChild(passCard);
        });
    } catch (error) {
        container.innerHTML = '<p style="color:red;">Could not load ISS pass data.</p>';
        console.error('Error fetching ISS passes:', error);
    }
}