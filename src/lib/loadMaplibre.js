export async function loadMaplibreGl(retries = 1) {
  try {
    return await import("maplibre-gl");
  } catch (err) {
    if (retries > 0) {
      await new Promise((resolve) => {
        setTimeout(resolve, 350);
      });
      return loadMaplibreGl(retries - 1);
    }
    throw err;
  }
}
