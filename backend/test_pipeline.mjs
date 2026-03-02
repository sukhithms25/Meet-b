async function testPipeline() {
    const baseUrl = 'http://localhost:3000/api';
    const email = `test-${Date.now()}@pipeline.com`;
    const password = 'password123';

    console.log('--- STARTING PIPELINE TEST ---');

    // 1. Register User
    let res = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Pipeline Tester', email, password })
    });
    let data = await res.json();
    const token = data.token;

    // 2. Create Meeting
    console.log('\n2. Creating meeting...');
    res = await fetch(`${baseUrl}/meetings/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: 'Full Pipeline Meeting' })
    });
    data = await res.json();
    const meetingId = data.meeting?.id;
    console.log(`Meeting Created: ${meetingId}`);

    // 3. End Meeting
    console.log('\n3. Ending meeting...');
    res = await fetch(`${baseUrl}/meetings/end`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ meetingId })
    });
    await res.json();
    console.log(`Meeting Ended`);

    // 4. Upload Recording
    console.log('\n4. Uploading recording...');
    res = await fetch(`${baseUrl}/recordings/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ meetingId, fileUrl: "https://example.com/mock-pipeline.mp4", duration: 3600 })
    });
    data = await res.json();
    console.log(`Recording Uploaded with Status: ${data.recording?.status}`);

    // 5. Generate Transcript
    console.log('\n5. Generating transcript...');
    res = await fetch(`${baseUrl}/transcripts/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ meetingId })
    });
    data = await res.json();
    console.log(`Transcript Response:`, JSON.stringify(data));

    // 6. Generate Summary (NEW)
    console.log('\n6. Generating summary...');
    res = await fetch(`${baseUrl}/summaries/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ meetingId })
    });
    data = await res.json();
    console.log(`Summary Status Code: ${res.status}`);
    // 7. Get Insights (NEW)
    console.log('\n7. Fetching Dashboard Insights...');
    res = await fetch(`${baseUrl}/meetings/${meetingId}/insights`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    data = await res.json();
    console.log(`Insights Status Code: ${res.status}`);
    console.log(`Insights Response:`, JSON.stringify(data, null, 2));
}

testPipeline().catch(console.error);
