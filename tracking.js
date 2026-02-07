document.addEventListener('DOMContentLoaded', () => {
    const loginPrompt = document.getElementById('login-prompt');
    const trackingSection = document.getElementById('tracking-section');

    if (localStorage.getItem('loggedIn') !== 'true') {
        if (loginPrompt) loginPrompt.style.display = 'block';
    } else {
        if (trackingSection) trackingSection.style.display = 'block';
    }

    const trackingForm = document.getElementById('tracking-form');
    if (trackingForm) {
        trackingForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const code = document.getElementById('tracking-code').value.trim().toUpperCase();
            const packageData = getPackageData(code);
            if (packageData) {
                document.getElementById('package-info').style.display = 'block';
                document.getElementById('status').textContent = `Status: ${packageData.status}`;
                document.getElementById('estimated-delivery').textContent = `Estimated Delivery: ${packageData.estimatedDelivery}`;
                startTracking(packageData, code);
            } else {
                alert('Invalid tracking code!');
            }
        });
    }

    // Auto-fill from URL or resume previous tracking
    const urlParams = new URLSearchParams(window.location.search);
    const codeFromUrl = urlParams.get('code')?.trim().toUpperCase();

    const trackingInput = document.getElementById('tracking-code');
    if (trackingInput) {
        if (codeFromUrl) {
            trackingInput.value = codeFromUrl;
        } else {
            // Try to resume last tracked package
            const saved = localStorage.getItem('packageTracking');
            if (saved) {
                try {
                    const data = JSON.parse(saved);
                    if (data.code && getPackageData(data.code)) {
                        trackingInput.value = data.code;
                        // Auto-start resume
                        const pkg = getPackageData(data.code);
                        startTracking(pkg, data.code);
                        return; // skip further auto-fill
                    }
                } catch (e) {}
            }
            trackingInput.value = 'TRACK456'; // default fallback
        }
        // Auto-submit if code is present
        if (trackingInput.value) {
            trackingForm.dispatchEvent(new Event('submit'));
        }
    }
});

// Simulated package data
function getPackageData(code) {
    const packages = {
        'TRACK456': {
            status: 'In Transit',
            estimatedDelivery: 'February 9, 2026',
            waypoints: [
                { lat: -33.8688, lng: 151.2093 },   // Sydney
                { lat: -25.0,    lng: 153.0     },
                { lat: -10.0,    lng: 155.0     },
                { lat:  0.0,     lng: 150.0     },
                { lat:  15.0,    lng: 145.0     },
                { lat:  35.6762, lng: 139.6503  }   // Tokyo
            ]
        },
        // add other codes if needed...
    };
    return packages[code] || null;
}

let map, marker, interval;

function startTracking(data, trackingCode) {
    if (map) map.remove();

    map = L.map('map').setView([0, 150], 3);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Start & End
    L.marker([data.waypoints[0].lat, data.waypoints[0].lng])
        .addTo(map)
        .bindPopup('Start: Sydney, Australia');

    L.marker([data.waypoints[data.waypoints.length - 1].lat, data.waypoints[data.waypoints.length - 1].lng])
        .addTo(map)
        .bindPopup('Destination: Tokyo, Japan');

    // Route line
    const routeCoords = data.waypoints.map(w => [w.lat, w.lng]);
    L.polyline(routeCoords, { color: 'blue', weight: 4, opacity: 0.7 }).addTo(map);

    marker = L.marker([data.waypoints[0].lat, data.waypoints[0].lng])
        .addTo(map)
        .bindPopup('Current Package Location');

    const TOTAL_DURATION_MS = 48 * 60 * 60 * 1000; // 48 hours

    // Try to resume from saved state
    let startTime = Date.now();
    let savedProgress = 0;

    const savedTracking = localStorage.getItem('packageTracking');
    if (savedTracking) {
        try {
            const saved = JSON.parse(savedTracking);
            if (saved.code === trackingCode && saved.startTime && saved.progress != null) {
                const elapsedSinceSave = Date.now() - saved.startTime;
                const totalElapsed = saved.progress * TOTAL_DURATION_MS + elapsedSinceSave;
                savedProgress = totalElapsed / TOTAL_DURATION_MS;
                if (savedProgress >= 1) {
                    savedProgress = 1;
                    localStorage.removeItem('packageTracking'); // clear finished
                } else {
                    startTime = saved.startTime; // keep original start time
                }
            }
        } catch (e) {}
    }

    // Save initial state if not resuming
    if (savedProgress === 0) {
        localStorage.setItem('packageTracking', JSON.stringify({
            code: trackingCode,
            startTime: startTime,
            progress: 0
        }));
    }

    clearInterval(interval);

    interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        let progress = savedProgress + (elapsed / TOTAL_DURATION_MS);
        progress = Math.min(progress, 1);

        // Save current progress periodically
        localStorage.setItem('packageTracking', JSON.stringify({
            code: trackingCode,
            startTime: startTime,
            progress: progress
        }));

        if (progress >= 1) {
            const end = data.waypoints[data.waypoints.length - 1];
            marker.setLatLng([end.lat, end.lng]);
            marker.bindPopup('Current Package Location: Arrived in Tokyo, Japan');
            document.getElementById('status').textContent = 'Status: Delivered';
            localStorage.removeItem('packageTracking'); // cleanup
            clearInterval(interval);
            return;
        }

        const numSegments = data.waypoints.length - 1;
        const segmentFloat = progress * numSegments;
        const currentSegment = Math.floor(segmentFloat);
        const segmentProgress = segmentFloat - currentSegment;

        if (currentSegment >= numSegments) return;

        const start = data.waypoints[currentSegment];
        const end   = data.waypoints[currentSegment + 1];

        const lat = start.lat + (end.lat - start.lat) * segmentProgress;
        const lng = start.lng + (end.lng - start.lng) * segmentProgress;

        marker.setLatLng([lat, lng]);

        // Optional: map.panTo([lat, lng]);

    }, 1000);
}