import sys, re, base64
open(sys.argv[1], 'wb').write(base64.b64decode(''.join(re.findall(r'IMG:([A-Za-z0-9+/=]+)', sys.stdin.read()))))
