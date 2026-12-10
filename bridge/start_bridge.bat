@echo off
title PipPilot MT5 bridge
cd /d "%~dp0"
python -c "import MetaTrader5" 2>nul || (echo Installing the MetaTrader5 Python package... & python -m pip install MetaTrader5)
python mt5_bridge.py %*
pause
