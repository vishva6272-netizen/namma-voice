import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Users, MessageSquare, Clock } from 'lucide-react';
import { Issue } from '../types';
import { StatusBadge } from './StatusBadge';
import { PriorityBadge } from './PriorityBadge';
import { useLanguage } from '../hooks/useLanguage';
import { getAssetUrl } from '../services/api';

interface IssueCardProps {
  issue: Issue;
}

export const IssueCard: React.FC<IssueCardProps> = ({ issue }) => {
  const { language } = useLanguage();
  const categoryLabel = language === 'ta' && issue.category_name_ta ? issue.category_name_ta : (issue.category_name || 'Civic Issue');

  const fallbackImage = `https://images.unsplash.com/photo-1541888946425-d0fbb1861593?auto=format&fit=crop&w=600&q=80`;

  return (
    <div className="bg-white rounded-xl border border-bordercol overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
      {/* Thumbnail */}
      <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
        <img
          src={getAssetUrl(issue.primary_image_url) || fallbackImage}
          alt={issue.title}
          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
          onError={(e) => {
            (e.target as HTMLImageElement).src = fallbackImage;
          }}
        />
        <div className="absolute top-3 left-3 flex items-center space-x-2">
          <StatusBadge status={issue.status} />
        </div>
        <div className="absolute top-3 right-3">
          <PriorityBadge priority={issue.priority} />
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-muted mb-2 font-medium">
            <span className="bg-sage/70 text-forest px-2 py-0.5 rounded-md font-semibold">
              {categoryLabel}
            </span>
            <span className="flex items-center">
              <Clock className="w-3.5 h-3.5 mr-1" />
              {new Date(issue.created_at).toLocaleDateString()}
            </span>
          </div>

          <Link to={`/issues/${issue.id}`} className="group">
            <h3 className="font-semibold text-navy text-lg leading-snug group-hover:text-teal transition-colors line-clamp-2">
              {issue.title}
            </h3>
          </Link>

          <p className="text-muted text-sm mt-2 line-clamp-2 leading-relaxed">
            {issue.description}
          </p>
        </div>

        <div className="pt-4 mt-4 border-t border-bordercol/60 flex items-center justify-between text-xs text-muted">
          <div className="flex items-center text-navy font-medium max-w-[55%] truncate">
            <MapPin className="w-3.5 h-3.5 text-teal mr-1 flex-shrink-0" />
            <span className="truncate">{issue.locality}, {issue.city}</span>
          </div>

          <div className="flex items-center space-x-3">
            <span className="flex items-center" title="Followers">
              <Users className="w-3.5 h-3.5 mr-1 text-muted" />
              {issue.followers_count}
            </span>
            <span className="flex items-center" title="Comments">
              <MessageSquare className="w-3.5 h-3.5 mr-1 text-muted" />
              {issue.comments_count}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

