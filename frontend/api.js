export async function uploadAudio(formData) {
    const response = await fetch("/upload", {
        method: "POST",
        body: formData
    });

    if (!response.ok) {
        throw new Error("Server error: " + response.status);
    }

    return response.json();
}