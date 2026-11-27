import http.server, os, sys, re
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

class H(http.server.BaseHTTPRequestHandler):
    def cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
    def do_OPTIONS(self):
        self.send_response(204); self.cors(); self.end_headers()
    def do_GET(self):
        self.send_response(200); self.cors(); self.send_header('Content-Type','text/plain'); self.end_headers(); self.wfile.write(b'receiver ok')
    def do_POST(self):
        name = re.sub(r'[^A-Za-z0-9_.-]', '_', self.path.strip('/')) or 'upload.bin'
        n = int(self.headers.get('Content-Length', 0))
        data = self.rfile.read(n)
        with open(os.path.join(OUT, name), 'wb') as f:
            f.write(data)
        self.send_response(200); self.cors(); self.end_headers(); self.wfile.write(b'ok %d' % len(data))

http.server.ThreadingHTTPServer(('127.0.0.1', int(os.environ.get('PORT','8766'))), H).serve_forever()
