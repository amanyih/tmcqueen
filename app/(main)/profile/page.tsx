"use client";

import {
  ActivityChart,
  PersonalBests,
  RecentRaces,
  RecentResults,
  UserProfileCard,
  WPMProgressionChart,
} from "@/features/profile/components";
const ProfilePage = () => {
  return (
    <div className="container mx-auto py-8 space-y-8">
      <UserProfileCard />
      <PersonalBests />
      <ActivityChart />
      <RecentResults />
      <WPMProgressionChart />
      <RecentRaces />
    </div>
  );
};

export default ProfilePage;
