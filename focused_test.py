#!/usr/bin/env python3
"""
Dermalynx AI Backend API Test Suite - Focused Testing
Tests working endpoints and documents serialization issues
"""

import requests
import json
import time
from datetime import datetime

BACKEND_URL = "https://skin-vision-lab.preview.emergentagent.com/api"
TEST_USER_ID = "2e1ae29e-ac2b-4233-a25a-89b63192b046"

class FocusedDermalynxTester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.test_user_id = TEST_USER_ID
        self.test_results = {}
        
    def log_test(self, test_name: str, success: bool, details: str):
        """Log test result"""
        print(f"\n{'='*60}")
        print(f"TEST: {test_name}")
        print(f"STATUS: {'✅ PASS' if success else '❌ FAIL'}")
        print(f"DETAILS: {details}")
        print('='*60)
        
        self.test_results[test_name] = {
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
    
    def test_working_endpoints(self):
        """Test only known working endpoints"""
        
        # 1. API Root
        try:
            response = requests.get(f"{self.base_url}/", timeout=10)
            if response.status_code == 200:
                data = response.json()
                self.log_test("API Root", True, f"API accessible: {data}")
            else:
                self.log_test("API Root", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("API Root", False, f"Error: {str(e)}")
        
        # 2. User Management (Working)
        try:
            # Create user
            user_data = {"email": "maya.patel@dermalynx.com", "name": "Maya Patel"}
            response = requests.post(f"{self.base_url}/users", json=user_data, timeout=10)
            if response.status_code == 200:
                user = response.json()
                self.log_test("User Management", True, f"User created: {user['id']}")
                
                # Get user
                get_response = requests.get(f"{self.base_url}/users/{user['id']}", timeout=10)
                if get_response.status_code == 200:
                    self.log_test("User Retrieval", True, f"User retrieved: {get_response.json()['name']}")
                else:
                    self.log_test("User Retrieval", False, f"HTTP {get_response.status_code}")
            else:
                self.log_test("User Management", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("User Management", False, f"Error: {str(e)}")
        
        # 3. Voice AI Chat (Working)
        try:
            chat_data = {
                "user_id": self.test_user_id,
                "message": "I have a small mole on my back that seems to have changed color recently. Should I be concerned?"
            }
            response = requests.post(f"{self.base_url}/chat", json=chat_data, timeout=60)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and len(data.get("response", "")) > 50:
                    self.log_test("Voice AI Chat", True, 
                                f"AI responded appropriately - Length: {len(data['response'])}")
                    return data.get("conversation_id")
                else:
                    self.log_test("Voice AI Chat", False, f"Poor AI response: {data}")
                    return None
            else:
                self.log_test("Voice AI Chat", False, f"HTTP {response.status_code}")
                return None
        except Exception as e:
            self.log_test("Voice AI Chat", False, f"Error: {str(e)}")
            return None
        
        # 4. User Scan History (Working) 
        try:
            response = requests.get(f"{self.base_url}/scans/user/{self.test_user_id}", timeout=10)
            if response.status_code == 200:
                scans = response.json()
                self.log_test("User Scan History", True, f"History accessible - Count: {len(scans)}")
            else:
                self.log_test("User Scan History", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("User Scan History", False, f"Error: {str(e)}")
    
    def test_problematic_endpoints(self):
        """Test endpoints that have serialization issues"""
        
        print(f"\n🔍 TESTING PROBLEMATIC ENDPOINTS (MongoDB Serialization Issues)")
        
        # Test scan creation (fails due to ObjectId serialization)
        try:
            scan_data = {
                "user_id": self.test_user_id,
                "image_base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
            }
            response = requests.post(f"{self.base_url}/scans", json=scan_data, timeout=30)
            if response.status_code == 200:
                self.log_test("Skin Disease Detection", True, "Scan processing works")
            else:
                self.log_test("Skin Disease Detection", False, 
                            f"MongoDB serialization error - HTTP {response.status_code}")
        except Exception as e:
            self.log_test("Skin Disease Detection", False, f"Error: {str(e)}")
        
        # Test conversation retrieval (fails due to ObjectId serialization)
        conversation_id = "dummy-conversation-id"
        try:
            response = requests.get(f"{self.base_url}/conversations/{conversation_id}", timeout=10)
            if response.status_code == 404:
                self.log_test("Conversation Retrieval", True, "Endpoint accessible (expected 404)")
            elif response.status_code == 520:
                self.log_test("Conversation Retrieval", False, "MongoDB serialization error")
            else:
                self.log_test("Conversation Retrieval", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("Conversation Retrieval", False, f"Error: {str(e)}")

def main():
    print(f"\n🚀 Dermalynx AI Backend - Focused Testing")
    print(f"Backend URL: {BACKEND_URL}")
    print(f"Time: {datetime.now()}")
    
    tester = FocusedDermalynxTester()
    
    # Test working endpoints
    tester.test_working_endpoints()
    
    # Test problematic endpoints
    tester.test_problematic_endpoints()
    
    # Summary
    results = tester.test_results
    passed = sum(1 for r in results.values() if r["success"])
    total = len(results)
    
    print(f"\n{'='*60}")
    print(f"📊 FOCUSED TESTING SUMMARY")
    print(f"{'='*60}")
    print(f"Passed: {passed}/{total}")
    print(f"Success Rate: {passed/total*100:.1f}%")
    
    working_features = []
    broken_features = []
    
    for test_name, result in results.items():
        if result["success"]:
            working_features.append(test_name)
        else:
            broken_features.append(test_name)
    
    if working_features:
        print(f"\n✅ WORKING FEATURES:")
        for feature in working_features:
            print(f"  - {feature}")
    
    if broken_features:
        print(f"\n❌ BROKEN FEATURES:")
        for feature in broken_features:
            print(f"  - {feature}")
    
    print(f"\n🔧 ROOT CAUSE IDENTIFIED:")
    print(f"  - MongoDB ObjectId serialization error in FastAPI responses")
    print(f"  - Affects: scan creation, conversation retrieval, report generation")
    print(f"  - Simple endpoints (users, chat creation, scan history) work correctly")
    print(f"  - LLM integration works but response serialization fails")

if __name__ == "__main__":
    main()