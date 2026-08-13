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
        UserType: "WebUser",
        EntityId: "0",
        SourceUserType: "",
        SourceEntityId: "",
        nbf: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 7776000   // 90 days
    };
    const encodedHeader = base64urlEncode(JSON.stringify(header));
    const encodedPayload = base64urlEncode(JSON.stringify(payload));
    return `${encodedHeader}.${encodedPayload}.`;       // trailing dot for alg: none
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
        'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36',
        'Accept': 'application/json, text/plain, */*',
        'Accept-Encoding': 'gzip, deflate, br, zstd',
        'Content-Type': 'application/json',
        'sec-ch-ua-platform': '"Android"',
        'authorization': `Bearer ${generateAstroyogiToken()}`,
        'accept-language': 'en-US',
        'sec-ch-ua': '"Not;A=Brand";v="8", "Chromium";v="150", "Google Chrome";v="150"',
        'sec-ch-ua-mobile': '?1',
        'origin': 'https://www.astroyogi.com',
        'sec-fetch-site': 'same-site',
        'sec-fetch-mode': 'cors',
        'sec-fetch-dest': 'empty',
        'referer': 'https://www.astroyogi.com/registration/login.aspx',
        'priority': 'u=1, i'
    };

    const body = JSON.stringify({
        phoneCode: '91',
        countryCode: 'IN',
        mobileNumber: cleanPhone,
        platform: 'Web',
        IpAddress: '27.59.124.205',
        requestType: 'call',
        countryCodeByHeader: 'IN'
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
};                status: 500,
                headers: { 'Content-Type': 'application/json' }
            });
        }
    }
};
