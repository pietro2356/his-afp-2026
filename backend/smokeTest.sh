echo -e '# 1. Login come infermiere (salva il cookie HttpOnly in /tmp/sio_cookies.txt)'
TOKEN_INF=$(curl -s -c /tmp/sio_cookies.txt -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"infermiere","password":"1234"}' | jq -r '.data.accessToken')

echo -e '\n\n# 2. Lettura lista pazienti con Bearer token -> atteso 200 OK)'
curl -i -H "Authorization: Bearer $TOKEN_INF" http://localhost:8080/admissions

echo -e '\n\n# 3. Tentativo di dimissione da parte dell''infermiere (es. id=1) -> atteso 403 Forbidden -----)'
curl -i -X PUT -H "Authorization: Bearer $TOKEN_INF" "http://localhost:8080/admissions/1/stato?stato=DIM"

echo -e '\n\n# 4. Rinnovo sessione tramite cookie HttpOnly (salva il nuovo cookie ruotato)'
curl -i -b /tmp/sio_cookies.txt -c /tmp/sio_cookies_new.txt -X POST http://localhost:8080/auth/refresh

echo -e '\n\n# 5. Reuse Detection: riprova con il vecchio cookie -> atteso 401 Unauthorized)'
curl -i -b /tmp/sio_cookies.txt -X POST http://localhost:8080/auth/refresh

echo -e '\n\n# Pulizia file temporanei'
rm -f /tmp/sio_cookies.txt /tmp/sio_cookies_new.txt
