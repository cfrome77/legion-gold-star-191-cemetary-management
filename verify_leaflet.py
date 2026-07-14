import subprocess
import time
from playwright.sync_api import sync_playwright
import os

def main():
    print("Starting Next.js server on port 3000...")
    # Clean up port 3000
    subprocess.run("kill $(lsof -t -i :3000) 2>/dev/null || true", shell=True)

    # Start server
    server_process = subprocess.Popen(
        "npm run dev",
        shell=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE
    )

    # Wait for server to start
    time.sleep(5)

    screenshot_dir = "/home/jules/verification/screenshots"
    os.makedirs(screenshot_dir, exist_ok=True)
    screenshot_path = os.path.join(screenshot_dir, "leaflet_verification.png")

    try:
        with sync_playwright() as p:
            print("Launching browser...")
            browser = p.chromium.launch()
            page = browser.new_page()

            # Go to the Oakridge Veterans Cemetery page
            cemetery_id = "dc29dfed-f7a4-4faa-a666-f8307e327123"
            url = f"http://localhost:3000/cemeteries/{cemetery_id}"
            print(f"Navigating to {url}...")
            page.goto(url)

            # Wait for Leaflet to stream and render
            print("Waiting for map and components to initialize...")
            page.wait_for_timeout(4000)

            # Take full page screenshot
            print("Capturing layout screenshot...")
            page.screenshot(path=screenshot_path, full_page=True)
            print(f"Screenshot successfully saved to {screenshot_path}")

            browser.close()

    finally:
        print("Stopping Next.js server...")
        server_process.terminate()
        server_process.wait()
        subprocess.run("kill $(lsof -t -i :3000) 2>/dev/null || true", shell=True)
        print("Done!")

if __name__ == "__main__":
    main()
