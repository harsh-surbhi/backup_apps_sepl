import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, Trash2, Search, ChevronLeft } from 'lucide-react';
import axios from 'axios';

interface ADUser {
  id: string;
  email: string;
  name: string;
  givenName: string;
  surname: string;
}

interface OrgNode {
  id: string;
  name: string;
  email?: string;
  role: string;
  children: OrgNode[];
}

const scrollbarHideStyles = `
  .hide-scrollbar {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
  .hide-scrollbar::-webkit-scrollbar {
    display: none;
  }
`;

// Create axios instance for admin endpoints
// Use /api for admin endpoints which come from the main backend
const adminClient = axios.create({
  baseURL: '/api',
});

adminClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('tt_token') || localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const adminApi = {
  getADUsers: () => adminClient.get('/admin/ad-users'),
  getOrgStructure: () => adminClient.get('/admin/org-structure'),
  saveOrgStructure: (orgStructure: any) => adminClient.post('/admin/org-structure/save', { orgStructure }),
  addUserToOrgNode: (nodeId: string, userId: string, email: string, name: string) =>
    adminClient.post(`/admin/org-structure/${nodeId}/users`, { userId, email, name }),
  removeUserFromOrgNode: (nodeId: string, userId: string) =>
    adminClient.delete(`/admin/org-structure/${nodeId}/users/${userId}`),
  addOrgNode: (parentNodeId: string, roleName: string, roleType?: string) =>
    adminClient.post(`/admin/org-structure/${parentNodeId}/nodes`, { roleName, roleType }),
};

export function AdminOrganization() {
  const [adUsers, setAdUsers] = useState<ADUser[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdPanelCollapsed, setIsAdPanelCollapsed] = useState(false);
  const [orgStructure, setOrgStructure] = useState<OrgNode>({
    id: 'director',
    name: 'Admin',
    role: 'director',
    children: [],
  });
  
  const [draggedUser, setDraggedUser] = useState<ADUser | null>(null);
  const [draggedNode, setDraggedNode] = useState<OrgNode | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['director']));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showHierarchyModal, setShowHierarchyModal] = useState(false);

  useEffect(() => {
    fetchADUsers();
    fetchOrgStructure();
  }, []);

  const fetchADUsers = async () => {
    try {
      const response = await adminApi.getADUsers();
      setAdUsers(response.data || []);
    } catch (err) {
      setError('Failed to fetch AD users');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOrgStructure = async () => {
    try {
      const response = await adminApi.getOrgStructure();
      if (response.data) {
        const normalized = ensureDefaultManagers({
          ...response.data,
          name: response.data.name || 'Admin',
          role: response.data.role || 'director',
        });
        setOrgStructure(normalized);
      }
    } catch (err) {
      console.error('Failed to fetch org structure:', err);
    }
  };

  const ensureDefaultManagers = (root: OrgNode): OrgNode => {
    if (!root.children || root.children.length === 0) {
      const managers: OrgNode[] = Array.from({ length: 3 }, (_, index) => ({
        id: `manager-${index + 1}`,
        name: `Manager ${index + 1}`,
        role: 'manager',
        children: [],
      }));
      return { ...root, name: 'Admin', role: 'director', children: managers };
    }
    return { ...root, name: 'Admin', role: 'director' };
  };

  const addUserToTree = (node: OrgNode, targetNodeId: string, user: ADUser): OrgNode => {
    if (node.id === targetNodeId) {
      const existingChild = node.children.find(child => child.id === user.id);
      if (existingChild) return node;
      return {
        ...node,
        children: [
          ...node.children,
          {
            id: user.id,
            name: user.name,
            email: user.email,
            role: 'user',
            children: [],
          },
        ],
      };
    }

    return {
      ...node,
      children: node.children.map(child => addUserToTree(child, targetNodeId, user)),
    };
  };

  const addRoleToTree = (node: OrgNode, parentNodeId: string, roleName: string, roleType: string): OrgNode => {
    if (node.id === parentNodeId) {
      const newNode: OrgNode = {
        id: `${roleType}-${Date.now()}`,
        name: roleName,
        role: roleType,
        children: [],
      };
      return { ...node, children: [...node.children, newNode] };
    }

    return {
      ...node,
      children: node.children.map(child => addRoleToTree(child, parentNodeId, roleName, roleType)),
    };
  };

  const moveNodeInTree = (node: OrgNode, nodeId: string, targetNodeId: string): OrgNode => {
    if (nodeId === targetNodeId) return node;

    const removed = removeNodeFromTree(node, nodeId);
    if (!removed.removedNode) return node;
    return insertNodeIntoTree(removed.updatedTree, targetNodeId, removed.removedNode);
  };

  const removeNodeFromTree = (node: OrgNode, nodeId: string): { updatedTree: OrgNode; removedNode?: OrgNode } => {
    let removedNode: OrgNode | undefined;
    const filteredChildren = node.children
      .filter(child => {
        if (child.id === nodeId) {
          removedNode = child;
          return false;
        }
        return true;
      })
      .map(child => {
        const result = removeNodeFromTree(child, nodeId);
        if (result.removedNode) removedNode = result.removedNode;
        return result.updatedTree;
      });

    return { updatedTree: { ...node, children: filteredChildren }, removedNode };
  };

  const insertNodeIntoTree = (node: OrgNode, targetNodeId: string, childNode: OrgNode): OrgNode => {
    if (node.id === targetNodeId) {
      return { ...node, children: [...node.children, childNode] };
    }

    return {
      ...node,
      children: node.children.map(child => insertNodeIntoTree(child, targetNodeId, childNode)),
    };
  };

  const removeUserFromTree = (node: OrgNode, userId: string): OrgNode => {
    return {
      ...node,
      children: node.children
        .filter(child => child.id !== userId)
        .map(child => removeUserFromTree(child, userId)),
    };
  };

  const userExistsInTree = (node: OrgNode, userId: string): boolean => {
    if (node.id === userId) return true;
    if (node.children && node.children.length > 0) {
      return node.children.some(child => userExistsInTree(child, userId));
    }
    return false;
  };

  const handleDragStart = (user: ADUser, e: React.DragEvent) => {
    setDraggedUser(user);
    setDraggedNode(null);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleNodeDragStart = (node: OrgNode, e: React.DragEvent) => {
    if (node.id === 'director') return;
    setDraggedNode(node);
    setDraggedUser(null);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDropOnNode = async (targetNodeId: string) => {
    if (!draggedUser && !draggedNode) return;

    if (draggedUser) {
      // Check if user already exists in the tree
      if (userExistsInTree(orgStructure, draggedUser.id)) {
        setError(`${draggedUser.name} is already added to the organization`);
        setDraggedUser(null);
        setTimeout(() => setError(''), 3000);
        return;
      }

      try {
        await adminApi.addUserToOrgNode(targetNodeId, draggedUser.id, draggedUser.email, draggedUser.name);
        setOrgStructure(prev => addUserToTree(prev, targetNodeId, draggedUser));
        setExpandedNodes(prev => new Set(prev).add(targetNodeId));
        setSuccess(`Added ${draggedUser.name} to organization`);
        setDraggedUser(null);
        setTimeout(() => setSuccess(''), 3000);
      } catch (err) {
        setError('Failed to add user to organization');
        console.error(err);
        setTimeout(() => setError(''), 3000);
      }
      return;
    }

    if (draggedNode) {
      if (draggedNode.id === targetNodeId) return;
      setOrgStructure(prev => moveNodeInTree(prev, draggedNode.id, targetNodeId));
      setExpandedNodes(prev => new Set(prev).add(targetNodeId));
      setDraggedNode(null);
    }
  };

  const toggleNodeExpand = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const handleRemoveUserFromNode = async (nodeId: string, userId: string) => {
    try {
      await adminApi.removeUserFromOrgNode(nodeId, userId);
      setOrgStructure(prev => removeUserFromTree(prev, userId));
      setSuccess('User removed from organization');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to remove user');
      console.error(err);
      setTimeout(() => setError(''), 3000);
    }
  };

  const handleAddChildRole = async (parentNodeId: string, roleName: string, roleType: string) => {
    if (!roleName.trim()) return;
    try {
      await adminApi.addOrgNode(parentNodeId, roleName, roleType);
      setSuccess(`Added ${roleName} role`);
      setOrgStructure(prev => addRoleToTree(prev, parentNodeId, roleName, roleType));
      setExpandedNodes(prev => new Set(prev).add(parentNodeId));
    } catch (err) {
      setError('Failed to add role');
      console.error(err);
      setTimeout(() => setError(''), 3000);
    }
  };

  // Added to satisfy TypeScript - used by renderOrgTree but not in main flow
  (handleAddChildRole);

  const renderOrgTree = (node: OrgNode, level: number = 0): JSX.Element => {
    const isExpanded = expandedNodes.has(node.id);
    const hasChildren = node.children && node.children.length > 0;
    const roleLabel = node.role === 'director' ? 'Admin' : node.role === 'manager' ? 'Manager' : 'Team Member';
    const initials = node.name
      .split(' ')
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    return (
      <div key={node.id} className="flex flex-col items-center">
        <div
          onDragOver={handleDragOver}
          onDrop={() => handleDropOnNode(node.id)}
          className={`rounded-xl border-2 border-dashed cursor-drop transition bg-white px-4 py-3 shadow-sm min-w-[180px] ${
            draggedUser || draggedNode ? 'border-blue-400 hover:bg-blue-50' : 'border-gray-300'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-semibold">
              {initials || 'U'}
            </div>
            <div
              className="flex-1"
              draggable={node.id !== 'director'}
              onDragStart={(e) => handleNodeDragStart(node, e)}
            >
              <div className="font-semibold text-gray-800">{node.name}</div>
              <div className="text-xs text-gray-500">{roleLabel}</div>
              {node.email && <div className="text-xs text-gray-500">{node.email}</div>}
            </div>
            {hasChildren ? (
              <button
                onClick={() => toggleNodeExpand(node.id)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            ) : (
              <div className="w-6" />
            )}
          </div>

          <div className="mt-3 flex items-center gap-2">
            {node.id === 'director' && (
              <button
                onClick={() => {
                  const nextIndex = node.children.filter(child => child.role === 'manager').length + 1;
                  const roleName = `Manager ${nextIndex}`;
                  handleAddChildRole(node.id, roleName, 'manager');
                }}
                className="px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded hover:bg-purple-200"
              >
                Add Manager
              </button>
            )}

            {node.role === 'manager' && (
              <button
                onClick={() => {
                  const roleName = window.prompt('Enter team role name');
                  if (roleName) handleAddChildRole(node.id, roleName, 'member');
                }}
                className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
              >
                Add Team Member
              </button>
            )}

            {node.id !== 'director' && (
              <button
                onClick={() => {
                  if (node.email) {
                    handleRemoveUserFromNode(node.id, node.id);
                  } else {
                    setOrgStructure(prev => removeUserFromTree(prev, node.id));
                  }
                }}
                className="p-1 text-red-600 hover:bg-red-100 rounded"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {isExpanded && hasChildren && (
          <div className="flex flex-col items-center">
            <div className="w-px h-6 bg-gray-300" />
            <div className="relative w-full flex justify-center">
              <div className="absolute top-0 left-0 right-0 h-px bg-gray-300" />
              <div className="flex gap-8 pt-4">
                {node.children.map((child) => (
                  <div key={child.id} className="flex flex-col items-center">
                    <div className="w-px h-4 bg-gray-300" />
                    {renderOrgTree(child, level + 1)}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderHierarchyOrgTree = (node: OrgNode): JSX.Element => {
    const hasChildren = node.children && node.children.length > 0;
    const roleLabel = node.role === 'director' ? 'Admin' : node.role === 'manager' ? 'Manager' : 'Team Member';
    const initials = node.name
      .split(' ')
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    return (
      <div key={node.id} className="flex flex-col items-center">
        <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm min-w-[180px]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-semibold">
              {initials || 'U'}
            </div>
            <div className="flex-1">
              <div className="font-semibold text-gray-800">{node.name}</div>
              <div className="text-xs text-gray-500">{roleLabel}</div>
              {node.email && <div className="text-xs text-gray-500">{node.email}</div>}
            </div>
          </div>
        </div>

        {hasChildren && (
          <div className="flex flex-col items-center">
            <div className="w-px h-6 bg-gray-300" />
            <div className="relative w-full flex justify-center">
              <div className="absolute top-0 left-0 right-0 h-px bg-gray-300" />
              <div className="flex gap-8 pt-4">
                {node.children.map(child => (
                  <div key={child.id} className="flex flex-col items-center">
                    <div className="w-px h-4 bg-gray-300" />
                    {renderHierarchyOrgTree(child)}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const handleSaveHierarchy = async () => {
    try {
      await adminApi.saveOrgStructure(orgStructure);
      setSuccess('Hierarchy saved');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to save hierarchy');
      setTimeout(() => setError(''), 3000);
    }
  };

  return (
    <>
      <style>{scrollbarHideStyles}</style>
      <div className="flex flex-col lg:flex-row w-full h-full bg-gray-50">
      {/* Alerts */}
      {error && (
        <div className="fixed top-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded z-50">
          <p>{error}</p>
        </div>
      )}
      {success && (
        <div className="fixed top-4 right-4 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded z-50">
          <p>{success}</p>
        </div>
      )}

      {/* Left Panel - Organization Hierarchy */}
      <div className="w-full lg:w-0 lg:flex-[2] bg-white overflow-auto border-b lg:border-b-0 lg:border-r border-gray-200 min-h-full">
        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-purple-700 text-white p-4 shadow">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Admin Structure – Drag users here and manage the hierarchy</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveHierarchy}
                className="px-3 py-1.5 text-xs bg-white/20 hover:bg-white/30 rounded"
              >
                Save
              </button>
              <button
                onClick={() => setShowHierarchyModal(true)}
                className="px-3 py-1.5 text-xs bg-white/20 hover:bg-white/30 rounded"
              >
                Show Hierarchy
              </button>
            </div>
          </div>
        </div>

        <div className="px-8 py-6 flex justify-start overflow-auto min-h-full">
          <div className="flex justify-start">
            {renderOrgTree(orgStructure)}
          </div>
        </div>
      </div>

      {/* Right Panel - AD Users List */}
      <div className={`bg-white overflow-auto min-h-full hide-scrollbar transition-all duration-300 ${
        isAdPanelCollapsed ? 'w-12 lg:w-12' : 'w-full lg:w-0 lg:flex-1'
      }`}>
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 shadow z-10">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              {!isAdPanelCollapsed && (
                <>
                  <h2 className="text-xl font-bold">Active Directory Users</h2>
                  <p className="text-sm text-blue-100 mt-1">
                    Drag users to the left to add them to the hierarchy
                  </p>
                </>
              )}
            </div>
            <button
              onClick={() => setIsAdPanelCollapsed(!isAdPanelCollapsed)}
              className="ml-2 p-2 hover:bg-blue-500 rounded-lg transition flex-shrink-0"
              title={isAdPanelCollapsed ? 'Expand panel' : 'Collapse panel'}
            >
              {isAdPanelCollapsed ? (
                <ChevronRight className="w-5 h-5" />
              ) : (
                <ChevronLeft className="w-5 h-5" />
              )}
            </button>
          </div>
          
          {/* Search Bar */}
          {!isAdPanelCollapsed && (
            <div className="mt-3 relative">
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 pl-10 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            </div>
          )}
        </div>

        <div className="p-4">
          {!isAdPanelCollapsed && (
            <>
              {loading ? (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <p className="text-gray-600 mt-2">Loading users...</p>
                </div>
              ) : adUsers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>No AD users found</p>
                </div>
              ) : (
                <div className="space-y-2">
              {adUsers
                .filter(user => 
                  user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  user.email.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map(user => (
                <div
                  key={user.id}
                  draggable
                  onDragStart={(e) => handleDragStart(user, e)}
                  className="p-3 bg-blue-50 border border-blue-200 rounded-lg cursor-move hover:bg-blue-100 transition"
                >
                  <div className="font-medium text-gray-800">{user.name}</div>
                  <div className="text-sm text-gray-600">{user.email}</div>
                </div>
              ))}
              {adUsers.filter(user => 
                user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.email.toLowerCase().includes(searchTerm.toLowerCase())
              ).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <p>No users match your search</p>
                </div>
              )}
            </div>
          )}
            </>
          )}
        </div>
      </div>

      {showHierarchyModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h3 className="text-lg font-semibold text-gray-800">Organization Hierarchy</h3>
              <button
                onClick={() => setShowHierarchyModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <div className="p-6 overflow-auto max-h-[70vh] flex justify-center">
              {renderHierarchyOrgTree(orgStructure)}
            </div>
          </div>
        </div>
      )}
      </div>
    </>
  );
}
