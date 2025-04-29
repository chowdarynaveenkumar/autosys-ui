"use client"

import type React from "react"
import { createContext, useState, useEffect, useContext } from "react"
import { v4 as uuidv4 } from "uuid"
import type { ServerConfig, ServerContextType } from "@/types/server-config"

// Create context with default values
const ServerContext = createContext<ServerContextType>({
  servers: [],
  selectedServer: null,
  addServer: () => {},
  updateServer: () => {},
  deleteServer: () => {},
  selectServer: () => {},
  isConfigured: false,
})

export const useServer = () => useContext(ServerContext)

export function ServerProvider({ children }: { children: React.ReactNode }) {
  const [servers, setServers] = useState<ServerConfig[]>([])
  const [selectedServer, setSelectedServer] = useState<ServerConfig | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)

  // Load saved servers from localStorage on mount
  useEffect(() => {
    try {
      const savedServers = localStorage.getItem("autosys_servers")
      const savedSelectedServerId = localStorage.getItem("autosys_selected_server")

      if (savedServers) {
        const parsedServers = JSON.parse(savedServers) as ServerConfig[]
        setServers(parsedServers)

        // Set the last selected server if it exists
        if (savedSelectedServerId) {
          const found = parsedServers.find((server) => server.id === savedSelectedServerId)
          if (found) {
            setSelectedServer(found)
          }
        }
      }
    } catch (error) {
      console.error("Error loading server configurations:", error)
    } finally {
      setIsLoaded(true)
    }
  }, [])

  // Save servers to localStorage when they change
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("autosys_servers", JSON.stringify(servers))
    }
  }, [servers, isLoaded])

  // Save selected server ID to localStorage when it changes
  useEffect(() => {
    if (isLoaded && selectedServer) {
      localStorage.setItem("autosys_selected_server", selectedServer.id)
    }
  }, [selectedServer, isLoaded])

  const addServer = (server: Omit<ServerConfig, "id">) => {
    const newServer = {
      ...server,
      id: uuidv4(),
    }

    setServers((prev) => [...prev, newServer])

    // Automatically select the server if it's the first one added
    if (servers.length === 0) {
      setSelectedServer(newServer)
    }
  }

  const updateServer = (server: ServerConfig) => {
    setServers((prev) => prev.map((s) => (s.id === server.id ? server : s)))

    // Update selected server if it was the one updated
    if (selectedServer && selectedServer.id === server.id) {
      setSelectedServer(server)
    }
  }

  const deleteServer = (serverId: string) => {
    setServers((prev) => prev.filter((server) => server.id !== serverId))

    // Clear selected server if it was the one deleted
    if (selectedServer && selectedServer.id === serverId) {
      const remainingServers = servers.filter((server) => server.id !== serverId)
      setSelectedServer(remainingServers.length > 0 ? remainingServers[0] : null)
    }
  }

  const selectServer = (serverId: string) => {
    const server = servers.find((s) => s.id === serverId)
    if (server) {
      setSelectedServer(server)
    }
  }

  return (
    <ServerContext.Provider
      value={{
        servers,
        selectedServer,
        addServer,
        updateServer,
        deleteServer,
        selectServer,
        isConfigured: servers.length > 0 && selectedServer !== null,
      }}
    >
      {children}
    </ServerContext.Provider>
  )
}
