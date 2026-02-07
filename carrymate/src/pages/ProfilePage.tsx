import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Shield,
  Star,
  Briefcase,
  LogOut,
  ChevronRight,
  Edit2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Header } from '../components/Header';
import { GlassCard } from '../components/GlassCard';
import { GradientButton } from '../components/GradientButton';
import { Avatar } from '../components/Avatar';
import { StatusBadge } from '../components/StatusBadge';
import { StarRating } from '../components/StarRating';
import { Input } from '../components/Input';
import { TextArea } from '../components/TextArea';

export function ProfilePage() {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    full_name: profile?.full_name || '',
    phone: profile?.phone || '',
    bio: profile?.bio || '',
  });

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: editForm.full_name,
          phone: editForm.phone,
          bio: editForm.bio,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) throw error;

      await refreshProfile();
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const menuItems = [
    {
      icon: Briefcase,
      label: 'My Trips',
      description: 'Trips you posted',
      onClick: () => navigate('/my-trips'),
    },
    {
      icon: Star,
      label: 'My Bookings',
      description: 'Your booking requests',
      onClick: () => navigate('/my-bookings'),
    },
  ];

  return (
    <div className="min-h-screen pb-24">
      <Header title="Profile" />

      <div className="p-4 space-y-4">
        {/* Profile Card */}
        <GlassCard heavy className="p-6">
          <div className="flex items-start gap-4">
            <Avatar
              src={profile?.avatar_url}
              name={profile?.full_name}
              size="xl"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-xl font-bold text-text-primary">
                  {profile?.full_name || 'User'}
                </h2>
                {profile?.is_verified && <StatusBadge type="verified" size="sm" />}
              </div>
              <p className="text-sm text-text-secondary mb-2">{profile?.email}</p>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1">
                  <StarRating rating={profile?.rating || 0} size="sm" readonly />
                  <span className="text-sm text-text-secondary">
                    ({profile?.total_reviews || 0})
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsEditing(true)}
              className="w-10 h-10 rounded-full bg-background-glass flex items-center justify-center hover:bg-background-glass-heavy transition-colors"
            >
              <Edit2 className="w-5 h-5 text-text-secondary" />
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-border-subtle">
            <div className="text-center">
              <p className="text-2xl font-bold text-text-primary">
                {profile?.total_trips || 0}
              </p>
              <p className="text-xs text-text-secondary">Trips</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-text-primary">
                {profile?.rating?.toFixed(1) || '0.0'}
              </p>
              <p className="text-xs text-text-secondary">Rating</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-text-primary">
                {profile?.total_reviews || 0}
              </p>
              <p className="text-xs text-text-secondary">Reviews</p>
            </div>
          </div>

          {profile?.bio && (
            <div className="mt-4 pt-4 border-t border-border-subtle">
              <p className="text-sm text-text-secondary">{profile.bio}</p>
            </div>
          )}
        </GlassCard>

        {/* Menu Items */}
        <div className="space-y-2">
          {menuItems.map((item) => (
            <GlassCard
              key={item.label}
              onClick={item.onClick}
              className="flex items-center justify-between cursor-pointer hover:border-border-focus"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent-purple/20 flex items-center justify-center">
                  <item.icon className="w-5 h-5 text-accent-purple" />
                </div>
                <div>
                  <p className="font-medium text-text-primary">{item.label}</p>
                  <p className="text-xs text-text-secondary">{item.description}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-text-tertiary" />
            </GlassCard>
          ))}
        </div>

        {/* Sign Out */}
        <GradientButton
          variant="outline"
          fullWidth
          onClick={handleSignOut}
          className="border-accent-error text-accent-error hover:bg-accent-error/10"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </GradientButton>
      </div>

      {/* Edit Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsEditing(false)}
          />
          <GlassCard heavy className="relative w-full max-w-sm p-6">
            <h3 className="text-xl font-semibold text-text-primary mb-4">
              Edit Profile
            </h3>
            <div className="space-y-4">
              <Input
                label="Full Name"
                value={editForm.full_name}
                onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                icon={<User className="w-5 h-5" />}
              />
              <Input
                label="Phone"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                icon={<Phone className="w-5 h-5" />}
              />
              <TextArea
                label="Bio"
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                placeholder="Tell us about yourself..."
              />
            </div>
            <div className="flex gap-3 mt-6">
              <GradientButton
                variant="secondary"
                onClick={() => setIsEditing(false)}
                fullWidth
              >
                Cancel
              </GradientButton>
              <GradientButton onClick={handleSave} loading={saving} fullWidth>
                Save
              </GradientButton>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
