// ========================
// Helper Functions
// ========================

function base64urlEncode(str) {
    return Buffer.from(str).toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

function randomAndroidId() {
    return Array.from({length: 8}, () => 
        Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0')
    ).join('');
}

function randomDeviceId() {
    return randomAndroidId();
}

function randomIP() {
    return Math.floor(Math.random() * 255) + 1 + '.' + 
           Math.floor(Math.random() * 256) + '.' + 
           Math.floor(Math.random() * 256) + '.' + 
           (Math.floor(Math.random() * 255) + 1);
}

function randomUserAgent() {
    const androidVersions = ['9', '10', '11', '12', '13', '14'];
    const androidVersion = androidVersions[Math.floor(Math.random() * androidVersions.length)];
    const chromeVersions = ['120', '121', '122', '123', '124', '125', '126', '127', '128', '129', '130', '131', '132', '133', '134', '135', '136', '137', '138', '139', '140', '141', '142', '143', '144', '145', '146', '147', '148'];
    const chromeVersion = chromeVersions[Math.floor(Math.random() * chromeVersions.length)];
    const models = ['RMX3081', 'SM-G998B', 'Pixel 6', 'OnePlus 9', 'SM-A528B', 'M2012K11AG', 'SM-N986B', 'Redmi Note 10', 'SM-G991B', 'Pixel 5'];
    const model = models[Math.floor(Math.random() * models.length)];
    const builds = ['RKQ1.211119.001', 'SP1A.210812.016', 'TP1A.220624.014', 'TQ3A.230901.001'];
    const build = builds[Math.floor(Math.random() * builds.length)];
    return `Mozilla/5.0 (Linux; Android ${androidVersion}; ${model} Build/${build}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVersion}.0.0.0 Mobile Safari/537.36`;
}

function generateAstroyogiToken() {
    const header = JSON.stringify({ alg: 'none', typ: 'JWT' });
    const payload = JSON.stringify({
        UserType: 'TtaAppUser',
        EntityId: '29426901',
        SourceUserType: 'TtaAppUser',
        SourceEntityId: '29426901',
        nbf: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 7776000
    });
    return base64urlEncode(header) + '.' + base64urlEncode(payload) + '.';
}

function generateAstroyogiWebToken() {
    const header = JSON.stringify({ alg: 'none', typ: 'JWT' });
    const payload = JSON.stringify({
        UserType: 'WebUser',
        EntityId: '0',
        SourceUserType: '',
        SourceEntityId: '',
        nbf: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 7776000
    });
    return base64urlEncode(header) + '.' + base64urlEncode(payload) + '.';
}

// ========================
// API Call Function
// ========================

async function callAPI(url, method, headers, data = null, retries = 2) {
    for (let attempt = 0; attempt <= retries; attempt++) {
        if (attempt > 0) {
            await new Promise(resolve => setTimeout(resolve, 500 * attempt));
        }
        
        try {
            const options = {
                method: method,
                headers: headers
            };
            
            if (data && method === 'POST') {
                options.body = data;
            }
            
            const response = await fetch(url, options);
            const httpcode = response.status;
            const responseText = await response.text();
            
            if (httpcode >= 200 && httpcode < 300) {
                return { response: responseText, httpcode: httpcode };
            }
            if (httpcode >= 400 && httpcode < 500 && httpcode != 429) {
                return { response: responseText, httpcode: httpcode };
            }
        } catch (error) {
            if (attempt === retries) {
                return { response: error.message, httpcode: 0 };
            }
        }
    }
    return { response: '', httpcode: 0 };
}

// ========================
// API Functions
// ========================

// API 1: Astroyogi Generate OTP (Mobile App)
async function api_astroyogi_generate(mobile) {
    const url = 'https://chapp.astroyogi.com/api/UserAccountV3/GenerateOtpV3';
    const data = new URLSearchParams({
        MobileNumber: mobile,
        PhonCode: '91',
        CountryCode: 'IN',
        Plateform: 'Android',
        IsResend: 'false',
        PhoneDeviceId: randomDeviceId()
    }).toString();
    const headers = {
        'Content-Type': 'application/x-www-form-urlencoded',
        'authorization': 'Bearer ' + generateAstroyogiToken(),
        'User-Agent': randomUserAgent(),
        'X-Forwarded-For': randomIP()
    };
    return callAPI(url, 'POST', headers, data);
}

// API 2: Astroyogi Send OTP (Web) - New API from kalki.json
async function api_astroyogi_web(mobile) {
    const url = 'https://comm.astroyogi.com/api/OtpComm/SendOtp';
    const ipAddress = randomIP();
    const data = JSON.stringify({
        phoneCode: '91',
        countryCode: 'IN',
        mobileNumber: mobile,
        platform: 'Web',
        IpAddress: ipAddress,
        requestType: 'call',
        countryCodeByHeader: 'IN'
    });
    const headers = {
        'Host': 'comm.astroyogi.com',
        'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36',
        'Accept': 'application/json, text/plain, */*',
        'Accept-Encoding': 'gzip, deflate, br, zstd',
        'Content-Type': 'application/json',
        'sec-ch-ua-platform': '"Android"',
        'authorization': 'Bearer ' + generateAstroyogiWebToken(),
        'accept-language': 'en-US',
        'sec-ch-ua': '"Not;A=Brand";v="8", "Chromium";v="150", "Google Chrome";v="150"',
        'sec-ch-ua-mobile': '?1',
        'origin': 'https://www.astroyogi.com',
        'sec-fetch-site': 'same-site',
        'sec-fetch-mode': 'cors',
        'sec-fetch-dest': 'empty',
        'referer': 'https://www.astroyogi.com/registration/login.aspx',
        'priority': 'u=1, i',
        'X-Forwarded-For': ipAddress
    };
    return callAPI(url, 'POST', headers, data);
}

// ========================
// Cloudflare Worker Handler
// ========================

export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        const mobile = url.searchParams.get('mobile');
        const api = url.searchParams.get('api') || 'web'; // Default: web
        
        // Agar mobile number nahi hai toh HTML form show karo
        if (!mobile) {
            return new Response(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Astroyogi OTP Generator</title>
                    <style>
                        body { font-family: Arial, sans-serif; max-width: 900px; margin: 20px auto; padding: 20px; }
                        input[type="text"] { padding: 10px; width: 250px; border: 2px solid #ddd; border-radius: 5px; font-size: 16px; }
                        button { padding: 10px 30px; background: #007bff; color: white; border: none; border-radius: 5px; font-size: 16px; cursor: pointer; }
                        button:hover { background: #0056b3; }
                        select { padding: 10px; width: 200px; border: 2px solid #ddd; border-radius: 5px; font-size: 16px; margin-left: 10px; }
                        h1 { color: #333; }
                        .info { background: #e8f4fd; padding: 15px; border-radius: 5px; margin: 20px 0; }
                        .form-group { margin: 20px 0; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
                    </style>
                </head>
                <body>
                    <h1>🚀 Astroyogi OTP Generator</h1>
                    <div class="info">
                        <strong>Features:</strong>
                        <ul>
                            <li>Fresh JWT tokens generated for each request</li>
                            <li>Random device IDs and fingerprints</li>
                            <li>Random User-Agent per request</li>
                            <li>Random IP addresses (X-Forwarded-For)</li>
                            <li>Auto-retry on failure</li>
                            <li>2 APIs available: Web & Mobile App</li>
                        </ul>
                    </div>
                    <form method="get" action="">
                        <div class="form-group">
                            <label for="mobile">Enter Mobile Number:</label>
                            <input type="text" id="mobile" name="mobile" placeholder="Enter 10 digit number" required>
                            <label for="api">API Type:</label>
                            <select id="api" name="api">
                                <option value="web">Web API (SendOtp)</option>
                                <option value="app">App API (GenerateOtpV3)</option>
                            </select>
                            <button type="submit">Send OTP</button>
                        </div>
                    </form>
                </body>
                </html>
            `, {
                headers: { 'Content-Type': 'text/html' }
            });
        }
        
        // Mobile number validate karo
        const cleanMobile = mobile.replace(/[^0-9]/g, '');
        if (cleanMobile.length !== 10) {
            return new Response('Please enter a valid 10-digit mobile number', {
                status: 400,
                headers: { 'Content-Type': 'text/plain' }
            });
        }
        
        // Select API based on parameter
        let apiFunction;
        let apiName;
        
        if (api === 'app') {
            apiFunction = api_astroyogi_generate;
            apiName = 'Astroyogi GenerateOtpV3 (App)';
        } else {
            apiFunction = api_astroyogi_web;
            apiName = 'Astroyogi SendOtp (Web)';
        }
        
        // API call karo
        try {
            const result = await apiFunction(cleanMobile);
            
            return new Response(JSON.stringify({
                mobile: mobile,
                api: apiName,
                status: result.httpcode,
                response: result.response.substring(0, 500)
            }, null, 2), {
                headers: { 
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                }
            });
        } catch (error) {
            return new Response(JSON.stringify({
                mobile: mobile,
                api: apiName,
                status: 'error',
                response: error.message
            }, null, 2), {
                headers: { 
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                }
            });
        }
    }
};
