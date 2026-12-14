# Run in a Colab or Kaggle notebook. Set NAME to "colab" or "kaggle".
# Check each platform's terms before tunneling; Colab restricts some proxy uses.
import subprocess, time, re, requests, os

NAME = "kaggle"                                  # or "colab"
HUB = "https://YOUR-APP.vercel.app"
SECRET = "YOUR_HUB_SECRET"
MODEL = "llama3.1:8b"

os.system("curl -fsSL https://ollama.com/install.sh | sh")
os.system("wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -O /usr/local/bin/cloudflared && chmod +x /usr/local/bin/cloudflared")
subprocess.Popen(["ollama", "serve"]); time.sleep(6)
os.system(f"ollama pull {MODEL}")

tun = subprocess.Popen(["cloudflared", "tunnel", "--url", "http://localhost:11434"],
                       stderr=subprocess.PIPE, text=True)
url = None
for line in tun.stderr:
    m = re.search(r"https://[a-z0-9-]+\.trycloudflare\.com", line)
    if m: url = m.group(0); break

while True:  # heartbeat: also tells the hub how long the GPU session has been up
    try:
        requests.post(f"{HUB}/api/register", headers={"x-hub-secret": SECRET},
                      json={"name": NAME, "url": url + "/v1"}, timeout=10)
    except Exception as e:
        print("heartbeat failed:", e)
    time.sleep(60)
