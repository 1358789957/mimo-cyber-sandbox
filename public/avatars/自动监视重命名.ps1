$path = $PSScriptRoot
$watcher = New-Object System.IO.FileSystemWatcher
$watcher.Path = $path
$watcher.IncludeSubdirectories = $true
$watcher.EnableRaisingEvents = $true

$action = {
    $filePath = $Event.SourceEventArgs.FullPath
    if (Test-Path $filePath) {
        $item = Get-Item $filePath
        if ($item.Attributes -notmatch "Directory") {
            $extension = [System.IO.Path]::GetExtension($filePath).ToLower()
            if ($extension -match "\.(jpg|jpeg|png|webp|bmp)$") {
                $folder = Split-Path $filePath -Parent
                $folderName = Split-Path $folder -Leaf
                
                # Wait a bit to ensure file is not locked
                Start-Sleep -Milliseconds 1000
                
                # Check for existing files to determine index
                $existing = Get-ChildItem -Path $folder -File | Where-Object { $_.Name -like "$folderName*" }
                $count = $existing.Count + 1
                
                $newName = "$folderName`_$count$extension"
                $destPath = Join-Path $folder $newName
                
                # Avoid renaming if already named correctly
                if ($item.Name -notlike "$folderName`_*") {
                    Rename-Item -Path $filePath -NewName $newName -ErrorAction SilentlyContinue
                    Write-Host "[Auto] Renamed $($item.Name) -> $newName in $folderName"
                }
            }
        }
    }
}

$createdEvent = Register-ObjectEvent $watcher "Created" -Action $action

Write-Host "=============================================="
Write-Host "   Avatar Auto-Rename Monitor is RUNNING      "
Write-Host "   Path: $path"
Write-Host "   Drop images into subfolders to auto-rename "
Write-Host "   Press Ctrl+C to stop                       "
Write-Host "=============================================="

try {
    while($true) { Start-Sleep 1 }
} finally {
    Unregister-Event -SourceIdentifier $createdEvent.Name
}
