@echo off
rem Run ONCE as administrator: allow other PCs to reach port 8765
netsh http add urlacl url=http://+:8765/ user=Everyone
netsh advfirewall firewall add rule name="KTQA Word render server" dir=in action=allow protocol=TCP localport=8765 profile=domain,private
echo.
echo Done. Now run start-server.bat
pause
