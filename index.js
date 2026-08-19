// Helper functions
function base64urlEncode(str) {
    return btoa(str)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

function generateToken() {
    const header = { alg: "none", typ: "JWT" };
    const payload = {
        UserType: "TtaAppUser",
        EntityId: "29426901",
        SourceUserType: "TtaAppUser",
        SourceEntityId: "29426901",
        nbf: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 7776000
    };
    const encodedHeader = base64urlEncode(JSON.stringify(header));
    const encodedPayload = base64urlEncode(JSON.stringify(payload));
    return `${encodedHeader}.${encodedPayload}.`;
}

function randomDeviceId() {
    const buf = new Uint8Array(8);
    crypto.getRandomValues(buf);
    return Array.from(buf).map(b => b.toString(16).padStart(2, '0')).join('');
}

function randomIP() {
    return Math.floor(Math.random() * 255) + 1 + '.' +
           Math.floor(Math.random() * 255) + '.' +
           Math.floor(Math.random() * 255) + '.' +
           (Math.floor(Math.random() * 254) + 1);
}

async function sendOTP(mobile) {
    const cleanPhone = mobile.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
        throw new Error('Mobile number must be exactly 10 digits');
    }

    const response = await fetch('https://comm.astroyogi.com/api/OtpComm/SendOtp', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'authorization': 'Bearer ' + generateToken(),
            'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36',
            'X-Forwarded-For': randomIP(),
            'Client-IP': randomIP()
        },
        body: JSON.stringify({
            phoneCode: '91',
            countryCode: 'IN',
            mobileNumber: cleanPhone,
            platform: 'Web',
            requestType: 'call',
            phoneDeviceId: randomDeviceId()
        })
    });

    const data = await response.json();
    return {
        success: response.status === 200,
        status: response.status,
        data: data
    };
}

function getHTML() {
    return `<!DOCTYPE html>
<html>
<head>
    <title>Voice OTP Sender</title>
    <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body {
            font-family: Arial, sans-serif;
            max-width: 500px;
            margin: 50px auto;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }
        .container {
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        }
        h1 { color: #333; text-align: center; margin-bottom: 20px; }
        input {
            width: 100%;
            padding: 12px;
            margin: 10px 0;
            border: 2px solid #ddd;
            border-radius: 5px;
            font-size: 16px;
        }
        input:focus {
            outline: none;
            border-color: #764ba2;
        }
        button {
            width: 100%;
            padding: 12px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            border-radius: 5px;
            font-size: 16px;
            cursor: pointer;
            font-weight: bold;
        }
        button:hover { opacity: 0.9; transform: scale(1.02); }
        button:disabled { opacity: 0.6; cursor: not-allowed; }
        #result {
            margin-top: 20px;
            padding: 15px;
            background: #f9f9f9;
            border-radius: 5px;
            display: none;
        }
        .success { color: green; font-weight: bold; }
        .error { color: red; font-weight: bold; }
        .loading { color: #764ba2; font-weight: bold; }
        pre {
            background: #eee;
            padding: 10px;
            border-radius: 5px;
            font-size: 12px;
            overflow-x: auto;
            margin-top: 10px;
        }
        .footer {
            text-align: center;
            margin-top: 20px;
            color: #666;
            font-size: 12px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>📞 Voice OTP Sender</h1>
        <input type="text" id="mobile" placeholder="Enter 10-digit number" maxlength="10">
        <button id="sendBtn" onclick="sendOTP()">🚀 Send OTP</button>
        <div id="result"></div>
        <div class="footer">⚡ Powered by Astroyogi API</div>
    </div>

    <script>
        async function sendOTP() {
            const mobile = document.getElementById('mobile').value.replace(/\\D/g, '');
            const resultDiv = document.getElementById('result');
            const sendBtn = document.getElementById('sendBtn');
            
            if (mobile.length !== 10) {
                resultDiv.innerHTML = '<p class="error">❌ Please enter valid 10-digit number</p>';
                resultDiv.style.display = 'block';
                return;
            }

            sendBtn.disabled = true;
            resultDiv.innerHTML = '<p class="loading">⏳ Sending OTP...</p>';
            resultDiv.style.display = 'block';

            try {
                const res = await fetch('/api/send?mobile=' + mobile);
                const data = await res.json();
                
                if (data.success) {
                    resultDiv.innerHTML = '<p class="success">✅ OTP sent successfully!</p>';
                } else {
                    resultDiv.innerHTML = '<p class="error">❌ Failed! Status: ' + data.status + '</p>';
                }
                
                if (data.data) {
                    resultDiv.innerHTML += '<pre>' + JSON.stringify(data.data, null, 2) + '</pre>';
                }
            } catch (error) {
                resultDiv.innerHTML = '<p class="error">❌ Error: ' + error.message + '</p>';
            } finally {
                sendBtn.disabled = false;
            }
        }

        document.getElementById('mobile').addEventListener('keypress', function(e) {
            if (e.key === 'Enter') sendOTP();
        });
    </script>
</body>
</html>`;
}

export default {
    async fetch(request) {
        const url = new URL(request.url);
        
        // API Endpoint
        if (url.pathname === '/api/send') {
            const mobile = url.searchParams.get('mobile');
            if (!mobile) {
                return new Response(JSON.stringify({ error: 'Mobile number required' }), {
                    status: 400,
                    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
                });
            }
            
            try {
                const result = await sendOTP(mobile);
                return new Response(JSON.stringify(result), {
                    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
                });
            } catch (error) {
                return new Response(JSON.stringify({ error: error.message }), {
                    status: 500,
                    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
                });
            }
        }
        
        // HTML Page
        return new Response(getHTML(), {
            headers: { 'Content-Type': 'text/html' }
        });
    }
};            });
        }
    }
};                status: 500,
                headers: { 'Content-Type': 'application/json' }
            });
        }
    }
};
