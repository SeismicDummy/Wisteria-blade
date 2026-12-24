/* Rules for the cars in the city (CITY and CARS in config.js). A car is { lane, x, kind }, and x is its middle.
   Cars always stop for you, so nobody ever gets hurt. */
const Traffic = (() => {
  const start = () => CARS.map(car => ({ ...car }));
  const bodyOf = car => CITY.lanes[car.lane].y - .35;

  const seesHero = (car, hero) => {
    const ahead = (hero.x - car.x) * CITY.lanes[car.lane].dir;
    return Math.abs(hero.y - bodyOf(car)) < 1.15 && ahead > -1.7 && ahead < CITY.see;
  };
  const behindCar = (car, cars) => cars.some(other => {
    const ahead = (other.x - car.x) * CITY.lanes[car.lane].dir;
    return other !== car && other.lane === car.lane && ahead > 0 && ahead < CITY.gap;
  });

  /* Off the map a car waits until the other end of its lane is free, and then comes back. */
  const update = (cars, hero, dt) => cars.map(car => {
    const { dir } = CITY.lanes[car.lane], first = dir > 0 ? -CITY.out : CITY.width + CITY.out, last = dir > 0 ? CITY.width + CITY.out : -CITY.out;
    if ((car.x - last) * dir >= 0) {
      const free = !cars.some(other => other !== car && other.lane === car.lane && Math.abs(other.x - first) < CITY.gap);
      return free ? { ...car, x: first } : car;
    }
    return seesHero(car, hero) || behindCar(car, cars) ? car : { ...car, x: car.x + dir * CITY.speed * dt };
  });

  /* Is there a car in this spot? */
  const blocks = (cars, x, y) => cars.some(car => Math.abs(car.x - x) < 1.3 && Math.abs(bodyOf(car) - y) < .55);

  return { start, update, blocks };
})();
