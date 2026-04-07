import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import { useAuth } from '../contexts/AuthContext';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const ProjectsPage = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    target_amount: '',
    deadline: '',
    status: 'active'
  });

  const canManage = user?.role === 'admin' || user?.role === 'treasurer';

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const { data } = await axios.get(`${BACKEND_URL}/api/projects`, {
        withCredentials: true
      });
      setProjects(data);
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        target_amount: parseFloat(formData.target_amount)
      };

      if (editingProject) {
        await axios.put(
          `${BACKEND_URL}/api/projects/${editingProject.id}`,
          payload,
          { withCredentials: true }
        );
      } else {
        await axios.post(
          `${BACKEND_URL}/api/projects`,
          payload,
          { withCredentials: true }
        );
      }
      setIsDialogOpen(false);
      resetForm();
      fetchProjects();
    } catch (error) {
      console.error('Error saving project:', error);
      alert(error.response?.data?.detail || 'Error saving project');
    }
  };

  const handleEdit = (project) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      description: project.description,
      target_amount: project.target_amount.toString(),
      deadline: project.deadline,
      status: project.status
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (projectId) => {
    if (window.confirm('Are you sure you want to delete this project?')) {
      try {
        await axios.delete(`${BACKEND_URL}/api/projects/${projectId}`, {
          withCredentials: true
        });
        fetchProjects();
      } catch (error) {
        console.error('Error deleting project:', error);
        alert(error.response?.data?.detail || 'Error deleting project');
      }
    }
  };

  const resetForm = () => {
    setEditingProject(null);
    setFormData({
      name: '',
      description: '',
      target_amount: '',
      deadline: '',
      status: 'active'
    });
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    resetForm();
  };

  const getProgressPercentage = (contributed, target) => {
    if (target === 0) return 0;
    return Math.min((contributed / target) * 100, 100);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-text-secondary">Loading projects...</p>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="projects-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-4xl sm:text-5xl tracking-tight leading-none text-text-primary mb-2">
            Projects
          </h1>
          <p className="text-base leading-relaxed text-text-secondary">
            Manage community projects and goals
          </p>
        </div>
        {canManage && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button
                data-testid="add-project-button"
                onClick={resetForm}
                className="bg-primary text-white hover:bg-primary-hover rounded-lg px-4 py-2"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Project
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-background-paper max-w-2xl">
              <DialogHeader>
                <DialogTitle className="font-heading text-2xl text-text-primary">
                  {editingProject ? 'Edit Project' : 'Create New Project'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Project Name</Label>
                  <Input
                    id="name"
                    data-testid="project-name-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="bg-background-paper border-border rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    data-testid="project-description-input"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                    rows={4}
                    className="bg-background-paper border-border rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="target_amount">Target Amount (Ksh)</Label>
                    <Input
                      id="target_amount"
                      data-testid="project-target-amount-input"
                      type="number"
                      step="0.01"
                      value={formData.target_amount}
                      onChange={(e) => setFormData({ ...formData, target_amount: e.target.value })}
                      required
                      className="bg-background-paper border-border rounded-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="deadline">Deadline</Label>
                    <Input
                      id="deadline"
                      data-testid="project-deadline-input"
                      type="date"
                      value={formData.deadline}
                      onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                      required
                      className="bg-background-paper border-border rounded-lg"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                    <SelectTrigger data-testid="project-status-select" className="bg-background-paper border-border rounded-lg">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active" data-testid="status-active-option">Active</SelectItem>
                      <SelectItem value="completed" data-testid="status-completed-option">Completed</SelectItem>
                      <SelectItem value="on_hold" data-testid="status-onhold-option">On Hold</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex space-x-3 pt-4">
                  <Button
                    type="submit"
                    data-testid="save-project-button"
                    className="flex-1 bg-primary text-white hover:bg-primary-hover rounded-lg"
                  >
                    {editingProject ? 'Update' : 'Create'}
                  </Button>
                  <Button
                    type="button"
                    onClick={handleDialogClose}
                    variant="outline"
                    className="flex-1 border-border rounded-lg"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.length > 0 ? (
          projects.map((project, index) => {
            const progress = getProgressPercentage(project.total_contributions, project.target_amount);
            return (
              <div
                key={project.id}
                data-testid={`project-card-${index}`}
                className="bg-background-paper p-6 rounded-xl border border-border shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="font-heading text-xl font-semibold text-text-primary mb-2">
                      {project.name}
                    </h3>
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                        project.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : project.status === 'completed'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {project.status.replace('_', ' ')}
                    </span>
                  </div>
                  {canManage && (
                    <div className="flex space-x-1">
                      <Button
                        data-testid={`edit-project-${index}`}
                        onClick={() => handleEdit(project)}
                        variant="ghost"
                        size="sm"
                        className="text-primary hover:bg-primary/10 rounded-lg"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      {user?.role === 'admin' && (
                        <Button
                          data-testid={`delete-project-${index}`}
                          onClick={() => handleDelete(project.id)}
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                <p className="text-text-secondary text-sm mb-4 line-clamp-3">
                  {project.description}
                </p>

                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-text-muted">Progress</span>
                    <span className="text-text-primary font-semibold">{progress.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-background-muted rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-primary h-full rounded-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-text-muted">Contributed:</span>
                    <span className="text-primary font-semibold">
                      Ksh {project.total_contributions.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Target:</span>
                    <span className="text-text-primary font-semibold">
                      Ksh {project.target_amount.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-border">
                    <span className="text-text-muted">Deadline:</span>
                    <span className="text-text-primary">{project.deadline}</span>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-12 text-center text-text-muted">
            No projects found. {canManage && 'Create your first project!'}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectsPage;
