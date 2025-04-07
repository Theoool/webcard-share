
'use client'

import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { motion } from "framer-motion";
import { User, Clock, Zap, Settings as SettingsIcon } from "lucide-react";
import { AccountSettings } from "@/components/settings/account-settings";
import { LinkSettings } from "@/components/settings/link-settings";
import { AiSettings } from "@/components/settings/ai-settings";

import useSettingsModleStore from "@/Store/counter-store";





export default function Settings() {

  const [activeTab, setActiveTab] = useState("account");
  const [isAiEnabled, setIsAiEnabled] = useState(false);
  const [autoCleanEnabled, setAutoCleanEnabled] = useState(false);
 
  const [aiProvider, setAiProvider] = useState("openai");
  const [apiKey, setApiKey] = useState("");
  const [chatModel, setChatModel] = useState("");
const [customBaseUrl, setCustomBaseUrl] = useState("");
 
  const [showApiKeyAlert, setShowApiKeyAlert] = useState(false);
  
  const { model, apikey, BaseURl, setModel, setApikey:SETAPI, setBaseURl, resetSettings } = useSettingsModleStore();

  useEffect(() => {

    if (BaseURl) {
     
      for (const [provider, url] of Object.entries(BaseURl)) {
        if (BaseURl === url) {
          setAiProvider(provider);
          break;
        } else if (provider === 'custom' && BaseURl !== '') {
          setAiProvider('custom');
          setCustomBaseUrl(BaseURl);
        }
      }
    }
    if (model) {
      setChatModel(model);
    }
    
    if (apikey) {
      SETAPI(apikey);
     
      
      setApiKey(apikey);
      
      setIsAiEnabled(true);
    }
 
  }, [model, apikey, BaseURl]);



  return (
    <div className="container mx-auto py-10 max-w-4xl px-4">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-8"
      >
        <div className="flex items-center gap-4">
          <SettingsIcon size={28} className=" text-borderColor" />
          <h1 className="text-3xl font-semibold text-borderColor">设置</h1>
        </div>

        <Tabs defaultValue="account" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-8 bg-card/50 backdrop-blur-sm p-1 rounded-lg border border-border/50 w-full justify-start space-x-2">
            <TabsTrigger 
              value="account" 
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md transition-all duration-200"
            >
              <User className="w-4 h-4 mr-2" />
              账户
            </TabsTrigger>
            <TabsTrigger 
              value="links" 
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md transition-all duration-200"
            >
              <Clock className="w-4 h-4 mr-2" />
              链接管理
            </TabsTrigger>
            {/* <TabsTrigger 
              value="search" 
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md transition-all duration-200"
            >
              <Clock className="w-4 h-4 mr-2" />
              搜索设置
            </TabsTrigger> */}
            <TabsTrigger 
              value="ai" 
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md transition-all duration-200"
            >
              <Zap className="w-4 h-4 mr-2" />
              AI 设置
            </TabsTrigger>
          </TabsList>

          <TabsContent value="account" className="space-y-6 mt-0">
            <AccountSettings />
          </TabsContent>

          <TabsContent value="links" className="space-y-6 mt-0">
            <LinkSettings />
          </TabsContent>
          
          <TabsContent value="ai" className="space-y-6 mt-0">
            <AiSettings />
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
 )}
   
 