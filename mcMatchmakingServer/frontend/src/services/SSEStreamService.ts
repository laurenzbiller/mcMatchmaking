export type SSEStream_EVENT = {
  onMatchFound?: () => void,
  onMatchStarted?: () => void,
  onMatchFinished?: () => void,
  onPlayerOffline?: () => void,
  onPlayerOnline?: () => void,
  onPlayerUUIDRegistered?: () => void,
  onMatchRoundDone?: () => void,
}

export class SSEStreamService {
  private static eventSource: EventSource | null = null;

  static async connect(handlers: SSEStream_EVENT) {
    this.disconnect();

    this.eventSource = new EventSource("/api/frontend/eventStream", {
      withCredentials: true,
    });
    this.eventSource.onopen = (e) => { console.log("open"); }
    this.eventSource.onmessage = (e) => {
      if (e.data.startsWith("UPDATE:")) {
        const splitMessage = e.data.split(":");
        switch (splitMessage[1]) {
          case "MATCH_FOUND":
            handlers.onMatchFound?.();
            break;
          case "MATCH_STARTED": {
            handlers.onMatchStarted?.();
            break;
          }
          case "MATCH_FINISHED": {
          handlers.onMatchFinished?.();
            break;
          }
          case "PLAYER_OFFLINE": {
          handlers.onPlayerOffline?.();
            break;
          }
          case "PLAYER_ONLINE": {
          handlers.onPlayerOnline?.();
            break;
          }
          case "PLAYER_UUID_REGISTERED": {
          handlers.onPlayerUUIDRegistered?.();
            break;
          }
          case "MATCH_ROUND_DONE": {
          handlers.onMatchRoundDone?.();
            break;
          }
        }
      }
    };
    this.eventSource.onerror = (_) => {
      this.connect(handlers);
    };
  }

  private static disconnect() {
    this.eventSource?.close();
    this.eventSource = null;
  }
}
