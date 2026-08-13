import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { configDotenv } from "dotenv";
import { PlayerRepository } from "./repositories/PlayerRepository.js";
import { PlayerService } from "./services/PlayerService.js";
import { GameRepository } from "./repositories/GameRepository.js";
import { db } from "./db.js";
import { GameService } from "./services/GameService.js";
import bodyParser from "body-parser";
import { QueueService } from "./services/Queueservice.js";
import { EventService } from "./services/EventService.js";
import jwt from "jsonwebtoken";
import {
  AUTHORIZATION_ERROR_TYPE,
  AuthorizationError,
} from "./errors/AuthorizationError.js";
import { BaseError } from "./errors/BaseError.js";
import {
  PARAMETER_LOCATION_TYPE,
  ParameterError,
} from "./errors/ParameterError.js";
import { GameResultsRepository } from "./repositories/GameResultsRepository.js";
import { EloService } from "./services/EloService.js";
import { PasswordRepository } from "./repositories/PasswordRepository.js";

configDotenv();
const app = express();
app.use(bodyParser.json());
app.use(express.static("public"));
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  }),
);

const eventService = new EventService();
const gameRepository = new GameRepository(db);
const playerRepository = new PlayerRepository(db);
const passwordRepository = new PasswordRepository(db);
const gameResultsRepository = new GameResultsRepository(db);
const eloService = new EloService(playerRepository);
const gameService = new GameService(
  gameRepository,
  eventService,
  gameResultsRepository,
  eloService,
);
const playerService = new PlayerService(
  gameRepository,
  playerRepository,
  eventService,
  passwordRepository,
);
const queueService = new QueueService(gameRepository, eventService, playerService);

function authenticateFrontend(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies.token; // Name muss zum Cookie-Namen beim Login passen
  if (!token)
    throw new AuthorizationError(AUTHORIZATION_ERROR_TYPE.FRONTEND_TOKEN);

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err)
      return res.status(403).json({ message: "Invalid or expired token" });
    req.player = decoded;
    next();
  });
}

// API ENDPOINTS PLUGIN
app.post("/api/plugin/sendGameUpdate", (req, res) => {
  if (req.headers.authorization != process.env.PLUGIN_API_TOKEN)
    throw new AuthorizationError(AUTHORIZATION_ERROR_TYPE.PLUGIN);
  const { gameUpdate, gameId, data } = req.body;

  if (!gameUpdate)
    throw new ParameterError("gameUpdate", PARAMETER_LOCATION_TYPE.BODY);
  if (typeof gameUpdate != "string")
    throw new ParameterError("gameUpdate", PARAMETER_LOCATION_TYPE.BODY, true);
  if (!gameId) throw new ParameterError("gameId", PARAMETER_LOCATION_TYPE.BODY);
  const parsedGameId = Number(gameId);
  if (isNaN(parsedGameId))
    throw new ParameterError("gameId", PARAMETER_LOCATION_TYPE.BODY, true);
  if (!data) throw new ParameterError("data", PARAMETER_LOCATION_TYPE.BODY);
  try {
    JSON.parse(data);
  } catch (_) {
    throw new ParameterError("data", PARAMETER_LOCATION_TYPE.BODY, true);
  }

  gameService.processGameUpdate(parsedGameId, gameUpdate, JSON.parse(data));
  res.send(":)");
});

app.post("/api/plugin/sendPlayerActitivityUpdate", (req, res) => {
  if (req.headers.authorization != process.env.PLUGIN_API_TOKEN)
    throw new AuthorizationError(AUTHORIZATION_ERROR_TYPE.PLUGIN);
  const { state, playerId } = req.body;

  if (!state) throw new ParameterError("state", PARAMETER_LOCATION_TYPE.BODY);
  if (typeof state != "string")
    throw new ParameterError("state", PARAMETER_LOCATION_TYPE.BODY, true);
  if (!playerId)
    throw new ParameterError("playerId", PARAMETER_LOCATION_TYPE.BODY);
  const parsedPlayerId = Number(playerId);
  if (isNaN(parsedPlayerId))
    throw new ParameterError("playerId", PARAMETER_LOCATION_TYPE.BODY, true);

  playerService.updatePlayerActivity(parsedPlayerId, state);
  res.json(":)");
});

// sse stream
app.get("/api/plugin/eventStream", (req, res) => {
  if (req.headers.authorization != process.env.PLUGIN_API_TOKEN)
    throw new AuthorizationError(AUTHORIZATION_ERROR_TYPE.PLUGIN);

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  eventService.registerPluginEventListener(res);

  const heartbeat = setInterval(() => {
    res.write(":heartbeat\n\n");
  }, 20000);

  req.on("close", () => {
    clearInterval(heartbeat);
    eventService.unregisterPluginEventListener();
    res.end();
  });
});

app.get("/api/plugin/getPlayerForMojangUUID/:mojangUUID", (req, res) => {
  if (req.headers.authorization != process.env.PLUGIN_API_TOKEN)
    throw new AuthorizationError(AUTHORIZATION_ERROR_TYPE.PLUGIN);
  const { mojangUUID } = req.params;

  if (!mojangUUID)
    throw new ParameterError("mojangUUID", PARAMETER_LOCATION_TYPE.PARAMS);
  if (typeof mojangUUID != "string")
    throw new ParameterError(
      "mojangUUID",
      PARAMETER_LOCATION_TYPE.PARAMS,
      true,
    );
  const player = playerService.findPlayerByMojangUUID(mojangUUID);
  if (!player)
    throw new ParameterError(
      "mojangUUID",
      PARAMETER_LOCATION_TYPE.PARAMS,
      true,
    );

  res.json(player);
  return;
});

app.post("/api/plugin/resolveTmpLinkToken", (req, res) => {
  if (req.headers.authorization != process.env.PLUGIN_API_TOKEN)
    throw new AuthorizationError(AUTHORIZATION_ERROR_TYPE.PLUGIN);
  const { mojangUUID, tmpLinkToken } = req.body;

  if (!mojangUUID)
    throw new ParameterError("mojangUUID", PARAMETER_LOCATION_TYPE.PARAMS);
  if (typeof mojangUUID != "string")
    throw new ParameterError(
      "mojangUUID",
      PARAMETER_LOCATION_TYPE.PARAMS,
      true,
    );
  if (!tmpLinkToken)
    throw new ParameterError("tmpLinkToken", PARAMETER_LOCATION_TYPE.PARAMS);
  if (typeof tmpLinkToken != "string")
    throw new ParameterError(
      "tmpLinkToken",
      PARAMETER_LOCATION_TYPE.PARAMS,
      true,
    );

  playerService.resolveTmpLinkToekn(req.body.tmpLinkToken, req.body.mojangUUID);
  res.send(":)");
});

app.get("/api/plugin/getGame/:gameId", (req, res) => {
  if (req.headers.authorization != process.env.PLUGIN_API_TOKEN)
    throw new AuthorizationError(AUTHORIZATION_ERROR_TYPE.FRONTEND);
  const { gameId } = req.params;
  if (!gameId)
    throw new ParameterError("gameId", PARAMETER_LOCATION_TYPE.PARAMS);
  const game = gameService.getGameById(Number.parseInt(gameId));
  if (!game)
    throw new ParameterError("gameId", PARAMETER_LOCATION_TYPE.PARAMS, true);
  res.json(game);
  return;
});

// FRONTEND API
app.get("/api/frontend/activePlayerGame", authenticateFrontend, (req, res) => {
  const id = playerService.findActivePlayerGame(
    Number.parseInt(req.player.id),
  );
  res.json({ "id": id });
});

app.post("/api/frontend/enterQueue", authenticateFrontend, (req, res) => {
  queueService.pushIntoQueue(req.player.id);
  res.send(":)");
});

app.get("/api/frontend/getPlayer", authenticateFrontend, (req, res) => {
  const player = playerService.findPlayerForId(req.player.id);
  res.json(player);
  return;
});

app.get("/api/frontend/createTmpLinkToken", authenticateFrontend, (req, res) => {
  const tmpToken = playerService.createTmpLinkToekn(req.player.id);
  if (!tmpToken)
    throw new BaseError("Player hat schon eine MojangUUID hinterlegt!", 400);
  res.json({ "tmpLinkToken": tmpToken });
  return;
});

app.get("/api/frontend/getPlayerActivity", authenticateFrontend, (req, res) => {
  res.json({ "online": playerService.getPlayerActivity(req.player.id) });
  return;
});

app.get("/api/frontend/getGame/:gameId", authenticateFrontend, (req, res) => {
  if (!req.params.gameId)
    throw new ParameterError("gameId", PARAMETER_LOCATION_TYPE.PARAMS);
  const parsedGameId: number = Number.parseInt(req.params.gameId);
  if (isNaN(parsedGameId))
    throw new ParameterError("gameId", PARAMETER_LOCATION_TYPE.PARAMS, true);

  res.json({
    game: gameService.getGameById(parsedGameId),
    gameResult: gameService.getGameResultByGameId(parsedGameId),
  });
  return;
});

app.get("/api/frontend/getLastGames/:limit", authenticateFrontend, (req, res) => {
  let limit: number;
  if (!req.params.limit) {
    limit = 5;
  } else {
    limit = Number.parseInt(req.params.limit);
    if (isNaN(limit))
      throw new ParameterError("limit", PARAMETER_LOCATION_TYPE.PARAMS, true);
  }

  res.json(gameService.getLastGames(req.player.id, limit));
  return;
});

app.get("/api/frontend/getPlayer/:getPlayerId", authenticateFrontend,  (req, res) => {
  if (!req.params.getPlayerId)
    throw new ParameterError("getPlayerId", PARAMETER_LOCATION_TYPE.PARAMS);
  const parsedGetPlayerId: number = Number.parseInt(req.params.getPlayerId);
  if (isNaN(parsedGetPlayerId))
    throw new ParameterError(
      "getPlayerId",
      PARAMETER_LOCATION_TYPE.PARAMS,
      true,
    );
  res.json(playerService.findPlayerForId(parsedGetPlayerId));
  return;
});

app.post("/api/frontend/signUp", async (req, res) => {
  const { username, password } = req.body;
  if (!username)
    throw new ParameterError("username", PARAMETER_LOCATION_TYPE.BODY);
  if (!password)
    throw new ParameterError("password", PARAMETER_LOCATION_TYPE.BODY);

  await playerService.createPlayer(username, password);
  res.send(":)")
  return;
});

app.post("/api/frontend/login", async (req, res) => {
  const { username, password } = req.body;
  const [token, id] = await playerService.confirmLogin(username, password);
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: "lax",
    maxAge: 60 * 60 * 1000 * 24 * 7,
  });
  res.json({ "id": id });
  return;
});

app.post('/api/frontend/logout', (req, res) => {
  res.clearCookie('token');
  res.send(":)");
});

app.get('/api/frontend/me', authenticateFrontend, (req, res) => {
  res.json({ "id": req.player.id});
});

// sse stream
app.get("/api/frontend/eventStream", authenticateFrontend, (req, res) => {

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  eventService.registerFrontendEventListener(req.player.id, res);

  const heartbeat = setInterval(() => {
    res.write(":heartbeat\n\n");
  }, 20000);

  req.on("close", () => {
    // Wenn Player von Frontend disconnected, dann wird auch Queue für ihn abgebrochen
    queueService.removeFromQueue(req.player.id);

    clearInterval(heartbeat);
    eventService.unregisterFrontendEventListener(req.player.id);
    res.end();
  });
});

// 404 HANDLING
app.use((req, res, next) => {
  next(new BaseError(`Route ${req.originalUrl} nicht gefunden`, 404));
});

// ERROR HANDLING
app.use((err: BaseError, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({
    error: err.message || "Interner Serverfehler",
  });
});

app.listen("3000", () => {
  setInterval(() => queueService.queueJobIntervaltick(), 2000);
  console.log("http://localhost:3000");
});
