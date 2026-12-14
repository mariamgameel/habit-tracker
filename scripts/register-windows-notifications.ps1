<#
.SYNOPSIS
    Registers the NativePHP Habit Tracker AppUserModelId for Windows 10/11 toast notifications in dev mode.

.DESCRIPTION
    In production builds (`php artisan native:build`), the Windows installer registers
    the app's AppUserModelId automatically. During local development (`php artisan native:run`),
    Windows drops Electron notifications unless the AppUserModelId is registered with a matching
    Start Menu shortcut and HKCU registry entry.
#>

param(
    [string]$AppId = "com.habittracker.desktop",
    [string]$DisplayName = "Habit Tracker"
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$electronExe = Join-Path $projectRoot "vendor\nativephp\desktop\resources\electron\node_modules\electron\dist\electron.exe"

if (-not (Test-Path $electronExe)) {
    throw "Electron executable not found at: $electronExe"
}

# 1. Register AppUserModelId under HKCU (current user only, no admin required)
$aumidKey = "HKCU:\Software\Classes\AppUserModelId\$AppId"
if (-not (Test-Path $aumidKey)) {
    New-Item -Path $aumidKey -Force | Out-Null
}
New-ItemProperty -Path $aumidKey -Name "DisplayName" -Value $DisplayName -PropertyType String -Force | Out-Null
New-ItemProperty -Path $aumidKey -Name "ShowInSettings" -Value 1 -PropertyType DWord -Force | Out-Null

# 2. Ensure Windows notification settings allow banners for this AppId
$notifSettingsKey = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Notifications\Settings\$AppId"
if (-not (Test-Path $notifSettingsKey)) {
    New-Item -Path $notifSettingsKey -Force | Out-Null
}
New-ItemProperty -Path $notifSettingsKey -Name "Enabled" -Value 1 -PropertyType DWord -Force | Out-Null
New-ItemProperty -Path $notifSettingsKey -Name "ShowInActionCenter" -Value 1 -PropertyType DWord -Force | Out-Null

# 3. Create a Start Menu shortcut with embedded System.AppUserModel.ID property
$startMenuDir = Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs"
$shortcutPath = Join-Path $startMenuDir "$DisplayName (Dev).lnk"

$csharp = @"
using System;
using System.Runtime.InteropServices;
using System.Text;

public static class ShortcutHelper
{
    [ComImport, Guid("00021401-0000-0000-C000-000000000046")]
    private class ShellLink {}

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("000214F9-0000-0000-C000-000000000046")]
    private interface IShellLinkW
    {
        void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszFile, int cchMaxPath, IntPtr pfd, uint fFlags);
        void GetIDList(out IntPtr ppidl);
        void SetIDList(IntPtr pidl);
        void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszName, int cchMaxName);
        void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string pszName);
        void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszDir, int cchMaxPath);
        void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string pszDir);
        void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszArgs, int cchMaxPath);
        void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string pszArgs);
        void GetHotkey(out short pwHotkey);
        void SetHotkey(short wHotkey);
        void GetShowCmd(out int piShowCmd);
        void SetShowCmd(int iShowCmd);
        void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszIconPath, int cchIconPath, out int piIcon);
        void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string pszIconPath, int iIcon);
        void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string pszPathRel, uint dwReserved);
        void Resolve(IntPtr hwnd, uint fFlags);
        void SetPath([MarshalAs(UnmanagedType.LPWStr)] string pszFile);
    }

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99")]
    private interface IPropertyStore
    {
        uint GetCount(out uint cProps);
        uint GetAt(uint iProp, out PROPERTYKEY pkey);
        uint GetValue(ref PROPERTYKEY key, out PROPVARIANT pv);
        uint SetValue(ref PROPERTYKEY key, ref PROPVARIANT pv);
        uint Commit();
    }

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("0000010b-0000-0000-C000-000000000046")]
    private interface IPersistFile
    {
        void GetClassID(out Guid pClassID);
        [PreserveSig] int IsDirty();
        void Load([MarshalAs(UnmanagedType.LPWStr)] string pszFileName, uint dwMode);
        void Save([MarshalAs(UnmanagedType.LPWStr)] string pszFileName, [MarshalAs(UnmanagedType.Bool)] bool fRemember);
        void SaveCompleted([MarshalAs(UnmanagedType.LPWStr)] string pszFileName);
        void GetCurFile([MarshalAs(UnmanagedType.LPWStr)] out string ppszFileName);
    }

    [StructLayout(LayoutKind.Sequential, Pack = 4)]
    private struct PROPERTYKEY
    {
        public Guid fmtid;
        public uint pid;
    }

    [StructLayout(LayoutKind.Explicit)]
    private struct PROPVARIANT
    {
        [FieldOffset(0)] public ushort vt;
        [FieldOffset(8)] public IntPtr pwszVal;
    }

    [DllImport("ole32.dll")]
    private static extern int PropVariantClear(ref PROPVARIANT pvar);

    public static void CreateShortcutWithAppId(string shortcutPath, string targetPath, string workingDir, string appId)
    {
        var link = (IShellLinkW)new ShellLink();
        link.SetPath(targetPath);
        link.SetWorkingDirectory(workingDir);
        link.SetDescription("Habit Tracker (NativePHP Dev)");

        var propStore = (IPropertyStore)link;
        var appIdKey = new PROPERTYKEY
        {
            fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"),
            pid = 5 // System.AppUserModel.ID
        };

        var pv = new PROPVARIANT
        {
            vt = 31, // VT_LPWSTR
            pwszVal = Marshal.StringToCoTaskMemUni(appId)
        };

        try
        {
            propStore.SetValue(ref appIdKey, ref pv);
            propStore.Commit();
        }
        finally
        {
            PropVariantClear(ref pv);
        }

        var persistFile = (IPersistFile)link;
        persistFile.Save(shortcutPath, true);
    }
}
"@

Add-Type -TypeDefinition $csharp
[ShortcutHelper]::CreateShortcutWithAppId($shortcutPath, $electronExe, $projectRoot, $AppId)

Write-Output "Registered Windows dev notifications successfully!"
Write-Output "  AppUserModelId : $AppId"
Write-Output "  DisplayName    : $DisplayName"
Write-Output "  Shortcut       : $shortcutPath"
