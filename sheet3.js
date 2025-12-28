// Global variables
let canvas, ctx;
let currentResults = null;

// ---------- ROTATIONAL LATENCY SETTINGS ----------
const RPM = 7200;

// Calculate rotational latency (average)
function calculateRotationalLatency(numRequests, rpm = RPM) {
    const avgRotationTime = (60 / rpm) / 2; // seconds
    return numRequests * avgRotationTime;
}

// Initialize canvas
window.addEventListener('load', () => {
    canvas = document.getElementById('canvas');
    ctx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
});

// Generate random disk requests
function generateRandomRequests() {
    const diskSize = +document.getElementById('diskSize').value;
    const requests = Array.from({ length: 8 }, () =>
        Math.floor(Math.random() * diskSize)
    );
    document.getElementById('requests').value = requests.join(', ');
}

// Parse input requests
function parseRequests() {
    return document
        .getElementById('requests')
        .value.split(',')
        .map(r => parseInt(r.trim()))
        .filter(Number.isFinite);
}

// ---------- COMMON SEEK LOGIC ----------
function calculateSeek(sequence) {
    let totalSeekTime = 0;
    for (let i = 1; i < sequence.length; i++) {
        totalSeekTime += Math.abs(sequence[i] - sequence[i - 1]);
    }
    return totalSeekTime;
}

// FCFS Algorithm
function fcfs(requests, initialHead) {
    const sequence = [initialHead, ...requests];
    const totalSeekTime = calculateSeek(sequence);
    const rotationalLatency = calculateRotationalLatency(requests.length);

    return {
        sequence,
        totalSeekTime,
        rotationalLatency,
        averageSeekTime: totalSeekTime / requests.length,
        headMovement: totalSeekTime
    };
}

// SSTF Algorithm
function sstf(requests, initialHead) {
    let currentHead = initialHead;
    const pending = [...requests];
    const sequence = [initialHead];

    while (pending.length) {
        pending.sort((a, b) =>
            Math.abs(currentHead - a) - Math.abs(currentHead - b)
        );
        currentHead = pending.shift();
        sequence.push(currentHead);
    }

    const totalSeekTime = calculateSeek(sequence);
    const rotationalLatency = calculateRotationalLatency(requests.length);

    return {
        sequence,
        totalSeekTime,
        rotationalLatency,
        averageSeekTime: totalSeekTime / requests.length,
        headMovement: totalSeekTime
    };
}

// SCAN Algorithm
function scan(requests, initialHead, diskSize, direction) {
    const sorted = [...requests].sort((a, b) => a - b);
    const left = sorted.filter(r => r < initialHead).reverse();
    const right = sorted.filter(r => r >= initialHead);

    let sequence = [initialHead];

    if (direction === 'right') {
        sequence.push(...right);
        if (right.length) sequence.push(diskSize - 1);
        sequence.push(...left);
    } else {
        sequence.push(...left);
        if (left.length) sequence.push(0);
        sequence.push(...right);
    }

    const totalSeekTime = calculateSeek(sequence);
    const rotationalLatency = calculateRotationalLatency(requests.length);

    return {
        sequence,
        totalSeekTime,
        rotationalLatency,
        averageSeekTime: totalSeekTime / requests.length,
        headMovement: totalSeekTime
    };
}

// C-SCAN Algorithm
function cscan(requests, initialHead, diskSize, direction) {
    const sorted = [...requests].sort((a, b) => a - b);
    const left = sorted.filter(r => r < initialHead);
    const right = sorted.filter(r => r >= initialHead);

    let sequence = [initialHead];

    if (direction === 'right') {
        sequence.push(...right, diskSize - 1, 0, ...left);
    } else {
        sequence.push(...left.reverse(), 0, diskSize - 1, ...right.reverse());
    }

    const totalSeekTime = calculateSeek(sequence);
    const rotationalLatency = calculateRotationalLatency(requests.length);

    return {
        sequence,
        totalSeekTime,
        rotationalLatency,
        averageSeekTime: totalSeekTime / requests.length,
        headMovement: totalSeekTime
    };
}

// Run simulation
function runSimulation() {
    const requests = parseRequests();
    const initialHead = +document.getElementById('initialHead').value;
    const diskSize = +document.getElementById('diskSize').value;
    const algorithm = document.getElementById('algorithm').value;
    const direction = document.getElementById('direction').value;

    if (initialHead < 0) {
        alert("Head position should be 0 or greater!");
        return;
    }

    if (!requests.length) {
        alert('Please enter valid disk requests!');
        return;
    }

    if (diskSize <= 0) {
        alert("Disk size must be greater than 0!");
        return;
    }

    const map = {
        fcfs: () => fcfs(requests, initialHead),
        sstf: () => sstf(requests, initialHead),
        scan: () => scan(requests, initialHead, diskSize, direction),
        cscan: () => cscan(requests, initialHead, diskSize, direction)
    };

    const names = {
        fcfs: 'FCFS',
        sstf: 'SSTF',
        scan: 'SCAN',
        cscan: 'C-SCAN'
    };

    currentResults = map[algorithm]();
    displayResults(currentResults, names[algorithm]);
    visualizeResults(currentResults, diskSize);
    displaySequence(currentResults.sequence);

    document.getElementById('comparisonTable').style.display = 'none';
}

// Display results
function displayResults(results, algorithmName) {
    document.getElementById('results').innerHTML = `
        <div class="result-card"><h3>Algorithm</h3><div class="value">${algorithmName}</div></div>
        <div class="result-card"><h3>Total Seek Time</h3><div class="value">${results.totalSeekTime}</div></div>
        <div class="result-card"><h3>Average Seek Time</h3><div class="value">${results.averageSeekTime.toFixed(2)}</div></div>
        <div class="result-card"><h3>Total Head Movement</h3><div class="value">${results.headMovement}</div></div>
        <div class="result-card"><h3>Rotational Latency (seconds)</h3><div class="value">${results.rotationalLatency.toFixed(4)}</div></div>
    `;
}

// Display sequence
function displaySequence(sequence) {
    const list = document.getElementById('sequenceList');
    document.getElementById('sequenceContainer').style.display = 'block';
    list.innerHTML = '';

    sequence.forEach((pos, i) => {
        const item = document.createElement('div');
        item.className = 'sequence-item';
        item.textContent = pos;
        item.style.animationDelay = `${i * 0.1}s`;
        list.appendChild(item);
    });
}

// Visualize results
function visualizeResults(results, diskSize) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const margin = 50;
    const w = canvas.width - 2 * margin;
    const h = canvas.height - 2 * margin;

    ctx.beginPath();
    ctx.moveTo(margin, margin);
    ctx.lineTo(margin, h + margin);
    ctx.lineTo(w + margin, h + margin);
    ctx.stroke();

    const seq = results.sequence;
    const step = w / (seq.length - 1);

    ctx.beginPath();
    seq.forEach((v, i) => {
        const x = margin + i * step;
        const y = margin + h - (v / diskSize) * h;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();

    seq.forEach((v, i) => {
        const x = margin + i * step;
        const y = margin + h - (v / diskSize) * h;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText(v, x, y - 10);
    });
}

// Reset simulation
function resetSimulation() {
    document.getElementById('requests').value = '98, 183, 37, 122, 14, 124, 65, 67';
    document.getElementById('initialHead').value = '53';
    document.getElementById('diskSize').value = '200';
    document.getElementById('algorithm').value = 'fcfs';
    document.getElementById('direction').value = 'right';

    document.getElementById('results').innerHTML = '';
    document.getElementById('sequenceContainer').style.display = 'none';
    document.getElementById('comparisonTable').style.display = 'none';

    ctx.clearRect(0, 0, canvas.width, canvas.height);
}
