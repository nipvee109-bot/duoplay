import type { Room, GameType, Question } from '../types';

export interface IRoomService {
  createRoom(hostName: string, gameType: GameType): Promise<{room: Room, playerId: string}>
  joinRoom(roomCode: string, playerName: string): Promise<{room: Room, playerId: string}>
  getRoom(roomId: string): Promise<Room | null>
  getRoomByCode(code: string): Promise<Room | null>
  leaveRoom(roomId: string, playerId: string): Promise<void>
  setReady(roomId: string, playerId: string, ready: boolean): Promise<void>
  startGame(roomId: string, hostId: string): Promise<void>
  subscribeToRoom(roomId: string, callback: (room: Room | null) => void): () => void
  submitAnswer(roomId: string, playerId: string, answer: string): Promise<void>
  revealAnswers(roomId: string, hostId: string, revealedAnswer?: string): Promise<void>
  updateScores(roomId: string, scores: Record<string, number>): Promise<void>
  nextRound(roomId: string, hostId: string, question: Question): Promise<void>
  finishGame(roomId: string, hostId: string): Promise<void>
  updateGameNight(roomId: string, gameNight: any): Promise<void>
  switchGame(roomId: string, gameType: GameType): Promise<void>
  selectGame(roomId: string, gameType: GameType): Promise<void>
  returnToLobby(roomId: string): Promise<void>
  playAgain(roomId: string): Promise<void>
  randomNextGame(roomId: string): Promise<GameType>
  setScoreMode(roomId: string, mode: 'per_game' | 'party_total'): Promise<void>
  updatePlayerName(roomId: string, playerId: string, newName: string): Promise<void>
}
