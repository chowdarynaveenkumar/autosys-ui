"use client"

import { useState } from "react"
import { PlusCircle, Trash2, Check, X, ServerIcon } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { useServer } from "@/providers/server-context"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export function ServerManagement() {
  const { servers, selectedServer, addServer, deleteServer, selectServer } = useServer()
  const { toast } = useToast()
  const [isAddServerDialogOpen, setIsAddServerDialogOpen] = useState(false)
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)

  const [newServer, setNewServer] = useState({
    name: "",
    host: "",
    port: "9443", // Default port
    username: "",
    password: "",
  })

  const handleAddServer = () => {
    // Validate inputs
    if (!newServer.name || !newServer.host || !newServer.username || !newServer.password) {
      toast({
        title: "Validation Error",
        description: "All fields are required",
        variant: "destructive",
      })
      return
    }

    // Add new server
    addServer(newServer)

    // Show success message
    toast({
      title: "Server Added",
      description: `Server ${newServer.name} has been added successfully`,
      variant: "default",
      className: "bg-status-success text-white border-status-success",
    })

    // Reset form
    setNewServer({
      name: "",
      host: "",
      port: "8443",
      username: "",
      password: "",
    })

    // Close dialog
    setIsAddServerDialogOpen(false)
  }

  const handleDeleteServer = () => {
    if (!selectedServer) return

    deleteServer(selectedServer.id)

    toast({
      title: "Server Deleted",
      description: `Server ${selectedServer.name} has been deleted`,
      variant: "default",
    })

    setIsDeleteConfirmOpen(false)
  }

  const handleSelectChange = (value: string) => {
    selectServer(value)
  }

  return (
    <Card className="border border-border/50 mb-4 transition-all duration-300 hover:shadow-sm">
      <CardContent className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <ServerIcon className="h-5 w-5 text-primary mr-1" />
          <span className="font-medium mr-2">Server:</span>

          <div className="flex-grow">
            <Select value={selectedServer?.id} onValueChange={handleSelectChange} disabled={servers.length === 0}>
              <SelectTrigger className="w-full md:w-[300px] transition-all duration-300 hover:border-primary/50">
                <SelectValue placeholder="Select a server" />
              </SelectTrigger>
              <SelectContent>
                {servers.map((server) => (
                  <SelectItem key={server.id} value={server.id} className="flex items-center">
                    {server.name}
                    <Badge variant="outline" className="ml-2 text-xs">
                      {server.host}:{server.port}
                    </Badge>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2 ml-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddServerDialogOpen(true)}
              className="flex items-center transition-all duration-300 hover:bg-primary/10 hover:text-primary hover:border-primary/50"
            >
              <PlusCircle className="h-4 w-4 mr-1" />
              Add Server
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDeleteConfirmOpen(true)}
              disabled={!selectedServer}
              className="flex items-center transition-all duration-300 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Delete Server
            </Button>
          </div>
        </div>
      </CardContent>

      {/* Add Server Dialog */}
      <Dialog open={isAddServerDialogOpen} onOpenChange={setIsAddServerDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add New Server</DialogTitle>
            <DialogDescription>Enter the server details to connect to AutoSys Web Services.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Server Name</Label>
              <Input
                id="name"
                value={newServer.name}
                onChange={(e) => setNewServer({ ...newServer, name: e.target.value })}
                placeholder="Production Server"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <Label htmlFor="host">Host</Label>
                <Input
                  id="host"
                  value={newServer.host}
                  onChange={(e) => setNewServer({ ...newServer, host: e.target.value })}
                  placeholder="hostname or IP address"
                />
              </div>
              <div>
                <Label htmlFor="port">Port</Label>
                <Input
                  id="port"
                  value={newServer.port}
                  onChange={(e) => setNewServer({ ...newServer, port: e.target.value })}
                  placeholder="9443"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={newServer.username}
                onChange={(e) => setNewServer({ ...newServer, username: e.target.value })}
                placeholder="username"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={newServer.password}
                onChange={(e) => setNewServer({ ...newServer, password: e.target.value })}
                placeholder="password"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddServerDialogOpen(false)}>
              <X className="h-4 w-4 mr-1" />
              Cancel
            </Button>
            <Button onClick={handleAddServer}>
              <Check className="h-4 w-4 mr-1" />
              Add Server
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the server configuration for
              <span className="font-semibold"> {selectedServer?.name}</span>. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteServer} className="bg-destructive hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
