// Development-only walkthrough. The same render loop and travel function as interactive play.
export function pilot(
  canvas: HTMLCanvasElement,
  places: [string, number, number][],
  travel: (a: [string, number, number]) => void,
  fly: () => void,
) {
  const button = document.createElement("button");
  document.body.append(button);
  button.style.cssText = "position:fixed;left:8px;bottom:9px;font-size:14px";
  button.textContent = "Run district checks";
  const tour: [string, number, number][] = [
    "Jones Park",
    "Wallace Park",
    "Locust works",
    "Ingersoll Airport",
    "Lakeland Park",
    "Big Creek Park",
    "North Main Street",
    "East Sycamore Street",
    "Eastview Elementary School",
    "Canton Lake",
    "Anderson Park",
    "South Fifth",
    "Graham Hospital",
    "Redcrest",
    "Opera House Plaza",
    "Historic Depot",
    "Majestic Theatre",
    "Canton High School",
    "Jones Park",
  ].map(
    (n) =>
      places.find((p) => p[0] === n) ??
      (n === "Locust works" ? [n, -3187, -54] : [n, -96, 1912]),
  );
  let i = -1,
    stable = 0,
    photos: unknown[] = [];
  button.onclick = () => {
    if (i === tour.length) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(photos)], { type: "application/json" }),
      );
      a.download = "Canton-views.json";
      a.click();
      return;
    }
    if (i !== -1) return;
    i = 0;
    travel(tour[0]);
  };
  return (ready: boolean, stats: string) => {
    if (i < 0 || i >= tour.length) return;
    button.textContent = "Checking " + tour[i][0];
    if (!ready) {
      stable = 0;
      return;
    }
    if (++stable < 4) return;
    photos.push({
      title: tour[i][0],
      stats,
      image: canvas.toDataURL("image/jpeg", 0.93),
    });
    if (++i === tour.length) {
      button.textContent = "Download district checks";
      return;
    }
    if (i === tour.length - 1) fly();
    travel(tour[i]);
    stable = 0;
  };
}
