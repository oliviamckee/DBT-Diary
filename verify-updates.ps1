param([switch]$Live)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
  $classes=''
  & ./build.ps1 -TestClasspath ([ref]$classes)
  $java = $env:JAVA_HOME
  if (!$java) { $java='C:\Program Files (x86)\Android\openjdk\jdk-17.0.12' }
  $json = 'build\android-json-test.jar'
  if (!(Test-Path -LiteralPath $json)) {
    Invoke-WebRequest -Uri 'https://repo.maven.apache.org/maven2/com/vaadin/external/google/android-json/0.0.20131108.vaadin1/android-json-0.0.20131108.vaadin1.jar' -OutFile $json
  }
  if ((Get-FileHash -LiteralPath $json).Hash -ne 'DFB7BAE2F404CFE0B72B4D23944698CB716B7665171812A0A4D0F5926C0FAC79') {throw 'Unexpected test dependency'}
  & "$java\bin\javac.exe" -cp "$json;$classes" -d build\test tests\ReleaseTest.java
  if ($LASTEXITCODE) {throw 'Failed compiling updater tests'}
  & "$java\bin\java.exe" -cp "$json;build\test;$classes" app.stillwater.diary.ReleaseTest
  if ($LASTEXITCODE) {throw 'Updater tests failed'}
  if($Live) {
    & "$java\bin\java.exe" '-Djavax.net.ssl.trustStoreType=Windows-ROOT' '-Djavax.net.ssl.trustStore=NONE' -cp "$json;build\test;$classes" app.stillwater.diary.ReleaseTest --live
    if ($LASTEXITCODE) {throw 'Live download failed'}
  }
} finally {Pop-Location}
