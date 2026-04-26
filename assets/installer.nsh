!macro customInit
  ; Force-kill the running app before installing the new version
  nsExec::ExecToLog 'taskkill /f /im "Clinic Management System.exe"'
  nsExec::ExecToLog 'taskkill /f /im "ClinicManagement.exe"'
  ; Wait a moment for the process to fully exit
  Sleep 2000
!macroend
