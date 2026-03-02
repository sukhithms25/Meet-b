
async function testUpload() {
    const baseUrl = 'http://localhost:3000/api';
    const email = `test-${Date.now()}@example.com`;
    const password = 'password123';

    console.log('1. Registering user...');
    let res = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Test User', email, password })
    });
    let data = await res.json();
    const token = data.token;

    if (!token) {
        console.error('Failed to get token:', data);
        return;
    }

    console.log('2. Creating meeting...');
    res = await fetch(`${baseUrl}/meetings/create`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title: 'Test Meeting for Recording' })
    });
    data = await res.json();
    const meetingId = data.meeting?.id;

    if (!meetingId) {
        console.error('Failed to create meeting:', data);
        return;
    }

    console.log(`Meeting created: ${meetingId}`);

    console.log('3. Ending meeting...');
    res = await fetch(`${baseUrl}/meetings/end`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ meetingId })
    });
    data = await res.json();

    if (res.status !== 200) {
        console.error('Failed to end meeting:', data);
        return;
    }

    console.log('4. Testing Upload route...');
    res = await fetch(`${baseUrl}/recordings/upload`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            meetingId,
            fileUrl: "https://example.com/mock-recording.mp4",
            duration: 3600
        })
    });

    console.log(`Upload status code: ${res.status}`);
    data = await res.json();
    console.log(`Returned status field: ${data.recording?.status}`);
    console.log('Full Upload Response:', JSON.stringify(data, null, 2));
}

testUpload().catch(console.error);
