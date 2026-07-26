// ========================
// Helper: base64url encode (no padding)
// ========================
function base64urlEncode(str) {
    return btoa(str)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

// ========================
// Generate fresh JWT (alg: none)
// ========================
function generateAstroyogiToken() {
    const header = { alg: "none", typ: "JWT" };
    const payload = {
        UserType: "TtaAppUser",
        EntityId: "29426901",
        SourceUserType: "TtaAppUser",
        SourceEntityId: "29426901",
        nbf: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 7776000   // 90 days
    };
    const encodedHeader = base64urlEncode(JSON.stringify(header));
    const encodedPayload = base64urlEncode(JSON.stringify(payload));
    return `${encodedHeader}.${encodedPayload}.`;       // trailing dot for alg: none
}

// ========================
// Generate random device ID (16 hex chars)
// ========================
function randomDeviceId() {
    const buf = new Uint8Array(8);
    crypto.getRandomValues(buf);
    return Array.from(buf)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}

// ========================
// Send Astroyogi Voice OTP
// ========================
async function sendAstroyogiVoiceOTP(phoneNumber) {
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
        throw new Error('Mobile number must be exactly 10 digits');
    }

    const url = 'https://comm.astroyogi.com/api/OtpComm/SendOtp';
    const headers = {
        'Host': 'comm.astroyogi.com',
        'authorization': `Bearer ${generateAstroyogiToken()}`,
        'versioncode': '579',
        'devicetype': 'Android',
        'content-type': 'application/json; charset=UTF-8',
        'accept-encoding': 'gzip',
        'user-agent': 'okhttp/4.12.0'
    };

    const body = JSON.stringify({
        countryCode: 'IN',
        mobileNumber: cleanPhone,
        phoneCode: '91',
        phoneDeviceId: randomDeviceId(),
        platform: 'Android',
        requestType: 'call'   // voice OTP
    });

    return await fetch(url, {
        method: 'POST',
        headers: headers,
        body: body
    });
}

// ========================
// Cloudflare Worker Entry Point
// ========================
export default {
    async fetch(request) {
        const url = new URL(request.url);
        const mobile = url.searchParams.get('mobile');

        // Validate mobile parameter
        if (!mobile) {
            return new Response(JSON.stringify({ error: 'Missing ?mobile parameter' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        try {
            const resp = await sendAstroyogiVoiceOTP(mobile);
            const result = await resp.json();

            return new Response(JSON.stringify({
                success: resp.status === 200,
                status: resp.status,
                data: result
            }), {
                status: resp.status,
                headers: { 'Content-Type': 'application/json' }
            });
        } catch (err) {
            return new Response(JSON.stringify({ error: err.message }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' }
            });
        }
    }
};