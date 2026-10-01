<#
Presses "Save" on the native "Save as" dialog that the Claude desktop app's built-in
browser opens for every download (its title looks like "blob:null/<guid>"), so images
generated in Gemini can be downloaded without clicking Save by hand.

Safety: it only touches a top-level dialog whose title matches -TitleLike AND whose
"File name" box matches -FileLike, so it never presses Save in an unrelated app.

Run it with Windows PowerShell, right before (or right after) clicking Download:
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools\accept_save_dialog.ps1
Exit code: 0 = pressed Save, 1 = no matching dialog before the timeout.
#>
param(
    [int]$TimeoutSec = 90,
    [string]$TitleLike = 'blob:*',
    [string]$FileLike = 'Gemini_Generated_Image_*'
)

Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

$AE = [System.Windows.Automation.AutomationElement]
$Scope = [System.Windows.Automation.TreeScope]

function New-Cond($prop, $value) { [System.Windows.Automation.PropertyCondition]::new($prop, $value) }
function New-And($a, $b) { [System.Windows.Automation.AndCondition]::new($a, $b) }

$isDialog = New-Cond ($AE::ClassNameProperty) '#32770'
# common file dialogs expose the "File name" box as a pane with id 1001 / class Edit,
# and the Save button as a pane with id 1 (IDOK) / class Button, whatever the Windows language
$isFileName = New-And (New-Cond ($AE::AutomationIdProperty) '1001') (New-Cond ($AE::ClassNameProperty) 'Edit')
$isSave = New-And (New-Cond ($AE::AutomationIdProperty) '1') (New-Cond ($AE::ClassNameProperty) 'Button')

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class DialogClick {
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);
    // BM_CLICK makes a standard Win32 button behave as if the user clicked it
    public static bool Click(IntPtr button) { return PostMessage(button, 0x00F5, IntPtr.Zero, IntPtr.Zero); }
}
'@

function Press($el) {
    $p = $null
    if ($el.TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern, [ref]$p)) { $p.Invoke(); return 'InvokePattern' }
    # the buttons of common file dialogs are plain Win32 windows with no UI Automation patterns
    $hwnd = [IntPtr]$el.Current.NativeWindowHandle
    if ($hwnd -ne [IntPtr]::Zero -and [DialogClick]::Click($hwnd)) { return 'BM_CLICK' }
    return $null
}

$deadline = (Get-Date).AddSeconds($TimeoutSec)
while ((Get-Date) -lt $deadline) {
    try {
        foreach ($dlg in $AE::RootElement.FindAll($Scope::Children, $isDialog)) {
            if ($dlg.Current.Name -notlike $TitleLike) { continue }

            $box = $dlg.FindFirst($Scope::Descendants, $isFileName)
            if (-not $box) { continue }
            $fileName = $box.Current.Name
            $p = $null
            if ($box.TryGetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern, [ref]$p) -and $p.Current.Value) {
                $fileName = $p.Current.Value
            }
            if ($fileName -notlike $FileLike) { continue }

            $save = $dlg.FindFirst($Scope::Descendants, $isSave)
            if (-not $save) { continue }
            $how = Press $save
            if ($how) {
                Write-Output "Save pressed for '$fileName' ($how)"
                exit 0
            }
        }
    } catch {
        # a window closed while we were looking at it; just look again
    }
    Start-Sleep -Milliseconds 300
}

Write-Output "No matching Save dialog within $TimeoutSec s"
exit 1
