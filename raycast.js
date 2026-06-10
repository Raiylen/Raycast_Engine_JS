const CONFIG = {
  TILE_SIZE: 64,
  MAP_NUM_ROWS: 11,
  MAP_NUM_COLS: 15,
};
CONFIG.WINDOW_WIDTH = CONFIG.MAP_NUM_COLS * CONFIG.TILE_SIZE;
CONFIG.WINDOW_HEIGHT = CONFIG.MAP_NUM_ROWS * CONFIG.TILE_SIZE;
CONFIG.FOV_ANGLE = 60 * (Math.PI / 180);
CONFIG.STRIP_WIDTH = 1;
CONFIG.NUM_RAYS = CONFIG.WINDOW_WIDTH / CONFIG.STRIP_WIDTH;
CONFIG.MINI_MAP_SCALE = 0.2;
CONFIG.DISTANCE_PROJECTION_PLANE = (CONFIG.WINDOW_WIDTH / 2) / Math.tan(CONFIG.FOV_ANGLE / 2);
CONFIG.MAX_DISTANCE = Math.sqrt(CONFIG.WINDOW_WIDTH ** 2 + CONFIG.WINDOW_HEIGHT ** 2);


class Map {
  constructor(p, config) {
    this.p = p;
    this.config = config;
    this.grid = [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1],
      [1, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 1, 0, 1],
      [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1],
      [1, 0, 0, 2, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
    ];
  }
  hasWallAt(posX, posY) {
    if (
      posX < 0 ||
      posX > this.config.WINDOW_WIDTH ||
      posY < 0 ||
      posY > this.config.WINDOW_HEIGHT
    ) {
      return true;
    }
    const mapGridIndexX = (posX / this.config.TILE_SIZE) | 0;
    const mapGridIndexY = (posY / this.config.TILE_SIZE) | 0;
    return this.grid[mapGridIndexY][mapGridIndexX] !== 0;
  }
  getTileAt(posX, posY) {
    const mapGridIndexX = (posX / this.config.TILE_SIZE) | 0;
    const mapGridIndexY = (posY / this.config.TILE_SIZE) | 0;
    return this.grid[mapGridIndexY]?.[mapGridIndexX];
  }
  render() {
    for (let i = 0; i < this.config.MAP_NUM_ROWS; i++) {
      for (let j = 0; j < this.config.MAP_NUM_COLS; j++) {
        const tileX = j * this.config.TILE_SIZE;
        const tileY = i * this.config.TILE_SIZE;
        const tileColor = this.grid[i][j] === 0 ? "#fff" : "#000";
        this.p.stroke("#222");
        this.p.fill(tileColor)
        this.p.rect(
          this.config.MINI_MAP_SCALE * tileX,
          this.config.MINI_MAP_SCALE * tileY,
          this.config.MINI_MAP_SCALE * this.config.TILE_SIZE,
          this.config.MINI_MAP_SCALE * this.config.TILE_SIZE
        );

      }
    }
  }
}

class Player {
  constructor (p, config) {
    this.p = p;
    this.config = config;
    this.x = config.WINDOW_WIDTH / 2;
    this.y = config.WINDOW_HEIGHT / 2;
    this.radius = 4;
    this.turnDirection = 0;
    this.walkDirection = 0;
    this.rotationAngle = Math.PI / 2;
    this.moveSpeed = 4.0;
    this.rotationSpeed = 3 * (Math.PI / 180); 
  }
  static normalizeRotationAngle(rotationAngle) {
    let normalizedAngle = rotationAngle % (2 * Math.PI);
    if (normalizedAngle < 0) {
      normalizedAngle += (2 * Math.PI);
    }
    return normalizedAngle;
  }
  update(hasCollision, walkDirection, turnDirection) {
    this.walkDirection = walkDirection;
    this.turnDirection = turnDirection;
    this.rotationAngle += turnDirection * this.rotationSpeed;
    const newX = this.x + walkDirection * this.moveSpeed * Math.cos(this.rotationAngle);
    const newY = this.y + walkDirection * this.moveSpeed * Math.sin(this.rotationAngle);
    if (!hasCollision(newX, newY)) {
      this.x = newX;
      this.y = newY;
    }
  }

  render() {
    this.p.noStroke();
    this.p.fill("red");
    this.p.circle(
      this.config.MINI_MAP_SCALE * this.x,
      this.config.MINI_MAP_SCALE * this.y,
      this.radius
    );
    this.p.stroke("blue");
    this.p.line(
      this.config.MINI_MAP_SCALE * this.x,
      this.config.MINI_MAP_SCALE * this.y,
      this.config.MINI_MAP_SCALE * (this.x + 40 * Math.cos(this.rotationAngle)),
      this.config.MINI_MAP_SCALE * (this.y + 40 * Math.sin(this.rotationAngle))
    );
  }
}

class Ray {
  constructor(p, config, rayID, playerXPos, playerYPos, offsetAngle, playerAngle) {
    this.p = p;
    this.config = config;
    this.rayID = rayID;
    this.startX = playerXPos;
    this.startY = playerYPos;
    this.offsetAngle = offsetAngle;
    this.rayAngle = playerAngle + offsetAngle;
    this.endX = 0;
    this.endY = 0;
    this.length = 0;
    this.vertHit = false;
    this.horzHit = false;
    this.tileTypeHit = 0;
  }

  get isRayFacingDown() {
    return this.rayAngle > 0 && this.rayAngle < Math.PI;
  }

  get isRayFacingUp() {
    return !this.isRayFacingDown;
  }

  get isRayFacingRight() {
    return this.rayAngle < 0.5 * Math.PI || this.rayAngle > 1.5 * Math.PI;
  }

  get isRayFacingLeft() {
    return !this.isRayFacingRight;
  }

  static TILE_COLORS = {
    1: { vertStart: "#FFFFFF", vertEnd: "#AAAAAA", horzStart: "#CCCCCC", horzEnd: "#555555" },
    2: { vertStart: "#88CCFF", vertEnd: "#2255AA", horzStart: "#66AADD", horzEnd: "#112244" },
    3: { vertStart: "#FFCC88", vertEnd: "#AA5522", horzStart: "#DD9966", horzEnd: "#442211" },
  }

  static colorCache = {};
  static createColorCache(p){
    for (const [tileType, colors] of Object.entries(Ray.TILE_COLORS)) {
      Ray.colorCache[tileType] = {
        vertStart: p.color(colors.vertStart),
        vertEnd: p.color(colors.vertEnd),
        horzStart: p.color(colors.horzStart),
        horzEnd: p.color(colors.horzEnd)
      }
    }
  }

  static normalizeAngle(angle) {
    let normalizedAngle = angle % (2 * Math.PI);
    if (normalizedAngle < 0) {
      normalizedAngle += (2 * Math.PI);
    }
    return normalizedAngle;
  }

  static distanceBetweenPoints(x1, y1, x2, y2) {
    return Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2);
  }

  update(playerX, playerY, playerAngle, hasCollision, getTileType) {
    this.startX = playerX;
    this.startY = playerY;
    this.rayAngle = Ray.normalizeAngle(playerAngle + this.offsetAngle);
    this.horzHit = false;
    this.vertHit = false;
    this.cast(hasCollision, getTileType);
  }

  cast(hasCollision, getTileType) {
    let { horzHitX, horzHitY, horzTileType } = this.getHorzCollision(hasCollision, getTileType);  
    let { vertHitX, vertHitY, vertTileType } = this.getVertCollision(hasCollision, getTileType);

    const horzDistance = (horzHitX !== null && horzHitY !== null)
      ? Ray.distanceBetweenPoints(this.startX, this.startY, horzHitX, horzHitY)
      : Number.MAX_VALUE;
    
    const vertDistance = (vertHitX !== null && vertHitY !== null)
      ? Ray.distanceBetweenPoints(this.startX, this.startY, vertHitX, vertHitY)
      : Number.MAX_VALUE;

    // store shortest distance as end point
    if (horzDistance < vertDistance) {
      this.length = horzDistance;
      this.endX = horzHitX;
      this.endY = horzHitY;
      this.tileTypeHit = horzTileType;
      this.horzHit = true;
    } else {
      this.length = vertDistance;
      this.endX = vertHitX;
      this.endY = vertHitY;
      this.tileTypeHit = vertTileType;
      this.vertHit = true;
    }

    // set the wall colors based on if it is vertical or horizontal
    const colors = Ray.colorCache[this.tileTypeHit] ?? Ray.colorCache[1];
    this.vertStartColor = colors.vertStart;  
    this.vertEndColor = colors.vertEnd;
    this.horzStartColor = colors.horzStart; 
    this.horzEndColor = colors.horzEnd;
  }
    
  getHorzCollision(hasCollision, getTileType) {
    let xIntercept, yIntercept;
    let xStep, yStep;

    // find the y-coord of nearest horizontal grid intersection
    yIntercept = Math.floor(this.startY / this.config.TILE_SIZE) * this.config.TILE_SIZE;
    if (this.isRayFacingDown) yIntercept += this.config.TILE_SIZE;

    // find the x-coord of nearest horizontal grid intersection
    xIntercept = this.startX + (yIntercept - this.startY) / Math.tan(this.rayAngle);

    // find the xStep and yStep increments
    yStep = this.config.TILE_SIZE;
    if (this.isRayFacingUp) yStep = -yStep;

    xStep = this.config.TILE_SIZE / Math.tan(this.rayAngle);
    if (this.isRayFacingLeft && xStep > 0) xStep = -xStep;
    else if (this.isRayFacingRight && xStep < 0) xStep = -xStep;
    
    // step thru intersections to find any collisions
    while (
      xIntercept >= 0 &&
      xIntercept <= this.config.WINDOW_WIDTH &&
      yIntercept >= 0 &&
      yIntercept <= this.config.WINDOW_HEIGHT
    ) {
      if(hasCollision(xIntercept, yIntercept - (this.isRayFacingUp ? 1 : 0))) { // offset is to avoid going thru the wall
        const tileType = getTileType(xIntercept, yIntercept - (this.isRayFacingUp ? 1 : 0));
        return { horzHitX: xIntercept, horzHitY: yIntercept, horzTileType: tileType };
      } else {
        xIntercept += xStep;
        yIntercept += yStep;
      }
    }
    return { horzHitX: null, horzHitY: null, horzTileType: null }
  }

  getVertCollision(hasCollision, getTileType) {
    let xIntercept, yIntercept;
    let xStep, yStep;
    
    // find the x-coord of nearest vertical grid intersection
    xIntercept = Math.floor(this.startX / this.config.TILE_SIZE) * this.config.TILE_SIZE;
    if (this.isRayFacingRight) xIntercept += this.config.TILE_SIZE; 

    // find the y-coord of nearest vertical grid intersection
    yIntercept = this.startY + (xIntercept - this.startX) * Math.tan(this.rayAngle);

    // find the xStep and yStep increments
    xStep = this.config.TILE_SIZE;
    if (this.isRayFacingLeft) xStep = -xStep;

    yStep = this.config.TILE_SIZE * Math.tan(this.rayAngle);
    if (this.isRayFacingUp && yStep > 0) yStep = -yStep;
    else if (this.isRayFacingDown && yStep < 0) yStep = -yStep;

    // step thru intersections to find any collisions
    while (
      xIntercept >= 0 &&
      xIntercept <= this.config.WINDOW_WIDTH &&
      yIntercept >= 0 &&
      yIntercept <= this.config.WINDOW_HEIGHT
    ) {
      if(hasCollision(xIntercept - (this.isRayFacingLeft ? 1 : 0), yIntercept)) { // offset is to avoid going thru the wall
        const tileType = getTileType(xIntercept - (this.isRayFacingLeft ? 1 : 0), yIntercept);
        return { vertHitX: xIntercept, vertHitY: yIntercept, vertTileType: tileType };
      } else {
        xIntercept += xStep;
        yIntercept += yStep;
      }
    }
    return { vertHitX: null, vertHitY: null, vertTileType: null }
  }

  render() {
    this.p.stroke("red");
    this.p.line(
      this.config.MINI_MAP_SCALE * this.startX,
      this.config.MINI_MAP_SCALE * this.startY,
      this.config.MINI_MAP_SCALE * this.endX,
      this.config.MINI_MAP_SCALE * this.endY
    ) 
  }
}

class Renderer {
  constructor (p, config) {
    this.p = p;
    this.config = config;
  }
  
  drawScene(rays) {
    rays.forEach((ray, i) => this.drawWallStrip(ray, i));
  }
  
  drawWallStrip(ray, i) {
    let projectedWallHeight, correctedRayLength;

    correctedRayLength = ray.length * Math.cos(ray.offsetAngle);
    projectedWallHeight = (this.config.TILE_SIZE / correctedRayLength)
      * this.config.DISTANCE_PROJECTION_PLANE;

    let color = this.getColor(ray);

    this.p.fill(color)
    this.p.noStroke();
    this.p.rect(
      i * this.config.STRIP_WIDTH,
      (this.config.WINDOW_HEIGHT / 2) - (projectedWallHeight / 2),
      this.config.STRIP_WIDTH,
      projectedWallHeight,
    ); 
  }

  getColor(ray) {
    const t = Math.min(ray.length / this.config.MAX_DISTANCE, 1);
    let startColor = ray.horzHit ? ray.horzStartColor : ray.vertStartColor;
    let endColor = ray.horzHit ? ray.horzEndColor : ray.vertEndColor;
    return this.p.lerpColor(startColor, endColor, t);
  }
}

const sketch = (p) => {
  let grid, player, renderer;
  let rays = [];
  let showMiniMap = true;

  p.setup = () => {
    p.createCanvas(CONFIG.WINDOW_WIDTH, CONFIG.WINDOW_HEIGHT);
    grid = new Map(p, CONFIG);
    player = new Player(p, CONFIG);
    renderer = new Renderer(p, CONFIG);
    createRays(p, CONFIG);
    initInput();
  };

  function createRays(p, config) {
    Ray.createColorCache(p);
    const angleStep = config.FOV_ANGLE / config.NUM_RAYS;
    for (let i = 0; i < config.NUM_RAYS; i++) {
      const rayID = i;
      const offset = -(config.FOV_ANGLE / 2) + (i * angleStep);
      rays.push(new Ray(p, config, rayID, player.x, player.y, offset, player.rotationAngle));
    }
  }

  function initInput() {
    p.keyPressed = () => {
      if (p.key === "m") showMiniMap = !showMiniMap;
    }
  }

  function getInput() {
    return {
      walkDirection: (p.keyIsDown(p.UP_ARROW) ? 1 : 0) - (p.keyIsDown(p.DOWN_ARROW) ? 1 : 0),   
      turnDirection: (p.keyIsDown(p.RIGHT_ARROW) ? 1 : 0) - (p.keyIsDown(p.LEFT_ARROW) ? 1 : 0),
    }; 
  }

  function update() {
    const {walkDirection, turnDirection} = getInput();
    player.update((x,y) => grid.hasWallAt(x, y), walkDirection, turnDirection);
    for (const ray of rays) {
      ray.update(player.x, player.y, player.rotationAngle,
        (x,y) => grid.hasWallAt(x, y),
        (x,y) => grid.getTileAt(x, y));
    }

  }

  p.draw = () => {
    p.clear();
    update();
    renderer.drawScene(rays);
    if (showMiniMap) {
      grid.render();
      for (const ray of rays) {
        ray.render();
      }
      player.render();
    }
  };
};

new p5(sketch)
