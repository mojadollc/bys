@echo off
SET PATH=%PATH%;C:\Program Files\Git\cmd
echo Adding files...
git -C "d:\BYS-BuildYourSuccess" add -A
echo Committing...
git -C "d:\BYS-BuildYourSuccess" commit -m "feat: phone+PIN auth, FCM push, phone-primary checkout"
echo Pushing...
git -C "d:\BYS-BuildYourSuccess" push origin main
echo Done!
pause
