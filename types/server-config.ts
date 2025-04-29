export interface ServerConfig {
  id: string
  name: string
  host: string
  port: string
  username: string
  password: string
}

export interface ServerContextType {
  servers: ServerConfig[]
  selectedServer: ServerConfig | null
  addServer: (server: Omit<ServerConfig, "id">) => void
  updateServer: (server: ServerConfig) => void
  deleteServer: (serverId: string) => void
  selectServer: (serverId: string) => void
  isConfigured: boolean
}
