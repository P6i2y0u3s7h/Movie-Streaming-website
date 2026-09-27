import React from 'react';

interface SkeletonProps {
  className?: string;
  rounded?: string;
  style?: React.CSSProperties;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', rounded = 'rounded-lg', style }) => (
  <div className={`skeleton ${rounded} ${className}`} style={style} />
);

export const MovieCardSkeleton: React.FC = () => (
  <div className="w-full">
    <div className="w-full skeleton rounded-[14px]" style={{ aspectRatio: '2/3' }} />
    <div className="mt-2.5 space-y-1.5 px-2.5 py-1">
      <Skeleton className="h-3 w-4/5 rounded" />
      <Skeleton className="h-3 w-1/2 rounded" />
    </div>
  </div>
);

export const HeroBannerSkeleton: React.FC = () => (
  <div className="relative w-full h-[68vh] sm:h-[72vh] md:h-[76vh] min-h-[480px] max-h-[680px] bg-cv-surface">
    <Skeleton className="absolute inset-0 rounded-none" />
    <div className="absolute inset-x-0 bottom-0 pb-9 sm:pb-11 lg:pb-12">
      <div className="cv-container">
        <div className="space-y-4 max-w-[700px]">
          <div className="hero-badges-row">
            <Skeleton className="h-[37px] lg:h-[39px] w-20 rounded-full" />
            <Skeleton className="h-[35px] lg:h-[37px] w-16 rounded-full" />
            <Skeleton className="h-[35px] lg:h-[37px] w-24 rounded-full" />
          </div>
          <Skeleton className="h-12 sm:h-16 w-64 md:w-96" />
          <Skeleton className="h-4 w-72 md:w-[540px]" />
          <Skeleton className="h-4 w-56 md:w-80" />
          <div className="flex gap-4 mt-6">
            <Skeleton className="h-[58px] w-[215px] rounded-[14px]" />
            <Skeleton className="h-[58px] w-[215px] rounded-[14px]" />
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const DetailsSkeleton: React.FC = () => (
  <div className="pt-16">
    <Skeleton className="w-full h-96 rounded-none" />
    <div className="max-w-screen-xl mx-auto px-4 md:px-8 -mt-20 relative z-10">
      <div className="flex gap-6">
        <Skeleton className="w-40 h-60 flex-shrink-0" />
        <div className="flex-1 space-y-4 pt-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-20 w-full" />
          <div className="flex gap-3">
            <Skeleton className="h-10 w-28 rounded-lg" />
            <Skeleton className="h-10 w-32 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default Skeleton;
