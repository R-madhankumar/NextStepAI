$mavenUrl = "https://archive.apache.org/dist/maven/maven-3/3.9.6/binaries/apache-maven-3.9.6-bin.zip"
$destDir = Join-Path $PSScriptRoot "..\.maven"
$zipFile = Join-Path $PSScriptRoot "..\.maven\maven.zip"

if (-not (Test-Path $destDir)) {
    New-Item -ItemType Directory -Path $destDir -Force | Out-Null
}

if (-not (Test-Path (Join-Path $destDir "apache-maven-3.9.6\bin\mvn.cmd"))) {
    Write-Host "Downloading Apache Maven..." -ForegroundColor Cyan
    Invoke-WebRequest -Uri $mavenUrl -OutFile $zipFile
    
    Write-Host "Extracting Apache Maven..." -ForegroundColor Cyan
    Expand-Archive -Path $zipFile -DestinationPath $destDir
    
    Write-Host "Cleaning up ZIP file..." -ForegroundColor Cyan
    Remove-Item -Path $zipFile -Force
    
    Write-Host "Maven installed successfully to $destDir" -ForegroundColor Green
} else {
    Write-Host "Maven is already installed." -ForegroundColor Green
}
